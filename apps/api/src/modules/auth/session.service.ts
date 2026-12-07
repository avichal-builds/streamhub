import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { SessionUser } from '@streamhub/shared';
import { jwtVerify, SignJWT } from 'jose';
import { ENV, type Env } from '../../config/env.js';
import type { Prisma, User } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infra/prisma.service.js';

export const ACCESS_TTL_S = 15 * 60;
export const REFRESH_TTL_S = 30 * 24 * 60 * 60;

/** Two tabs may refresh with the same token at once; that is not theft. */
const REUSE_GRACE_MS = 10_000;

export interface SessionTokens {
  access: string;
  refresh: string;
}

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

export const toSessionUser = (user: User): SessionUser => ({
  id: user.id,
  email: user.email,
  displayName: user.displayName,
  avatarUrl: user.avatarUrl,
  role: user.role,
  createdAt: user.createdAt.toISOString(),
});

/**
 * Short-lived signed access tokens plus single-use refresh tokens. Each sign-in starts a token
 * family; presenting an already used refresh token revokes the whole family.
 */
@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);
  private readonly key: Uint8Array;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) env: Env,
  ) {
    this.key = new TextEncoder().encode(env.JWT_SECRET);
  }

  async start(userId: string): Promise<SessionTokens> {
    await this.prisma.refreshToken.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
    return this.issue(this.prisma, userId, randomUUID());
  }

  /** Returns the user behind an access token. Read fresh, so a suspension applies at once. */
  async userFromAccess(token: string | undefined): Promise<SessionUser | null> {
    if (!token) return null;
    let userId: string | undefined;
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: ['HS256'],
        issuer: 'streamhub',
      });
      userId = payload.sub;
    } catch {
      return null;
    }
    if (!userId) return null;
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    return user?.status === 'active' ? toSessionUser(user) : null;
  }

  /** Swaps a refresh token for a new pair, or returns null when it is no longer good. */
  async rotate(token: string): Promise<{ user: SessionUser; tokens: SessionTokens } | null> {
    return this.withFamily(token, async (tx, familyId) => {
      const row = await tx.refreshToken.findUnique({
        where: { tokenHash: hash(token) },
        include: { user: true },
      });
      const now = new Date();
      if (!row || row.expiresAt <= now) return null;

      if (row.user.status !== 'active') {
        await this.revokeFamily(tx, familyId);
        return null;
      }
      if (row.revokedAt) {
        const live = await tx.refreshToken.count({ where: { familyId, revokedAt: null } });
        if (!live) return null;
        if (now.getTime() - row.revokedAt.getTime() > REUSE_GRACE_MS) {
          this.logger.warn(`Refresh token reused; session revoked for user ${row.userId}`);
          await this.revokeFamily(tx, familyId);
          return null;
        }
      } else {
        await tx.refreshToken.update({ where: { id: row.id }, data: { revokedAt: now } });
      }
      return { user: toSessionUser(row.user), tokens: await this.issue(tx, row.userId, familyId) };
    });
  }

  async end(token: string): Promise<void> {
    await this.withFamily(token, (tx, familyId) => this.revokeFamily(tx, familyId));
  }

  /** Runs `work` with the token's family locked, so sign-out and refresh cannot overlap. */
  private async withFamily<T>(
    token: string,
    work: (tx: Prisma.TransactionClient, familyId: string) => Promise<T>,
  ): Promise<T | null> {
    const found = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hash(token) },
      select: { familyId: true },
    });
    if (!found) return null;
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${found.familyId}, 0))`;
      return work(tx, found.familyId);
    });
  }

  private async revokeFamily(tx: Prisma.TransactionClient, familyId: string): Promise<void> {
    await tx.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issue(
    db: Prisma.TransactionClient,
    userId: string,
    familyId: string,
  ): Promise<SessionTokens> {
    const refresh = randomBytes(32).toString('base64url');
    await db.refreshToken.create({
      data: {
        userId,
        familyId,
        tokenHash: hash(refresh),
        expiresAt: new Date(Date.now() + REFRESH_TTL_S * 1000),
      },
    });
    const access = await new SignJWT()
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer('streamhub')
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime(`${ACCESS_TTL_S}s`)
      .sign(this.key);
    return { access, refresh };
  }
}
