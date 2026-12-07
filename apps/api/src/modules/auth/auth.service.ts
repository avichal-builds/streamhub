import { randomBytes } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import type { LoginInput, RegisterInput, SessionUser } from '@streamhub/shared';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infra/prisma.service.js';
import { toSessionUser } from './session.service.js';

/** Argon2id (the library default) with the OWASP minimum cost. */
const ARGON2 = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

@Injectable()
export class AuthService {
  /** Checked when the email is unknown, so response time does not reveal who has an account. */
  private readonly decoy = hash(randomBytes(16), ARGON2);

  constructor(private readonly prisma: PrismaService) {}

  async register({ email, displayName, password }: RegisterInput): Promise<SessionUser> {
    const passwordHash = await hash(password, ARGON2);
    try {
      return toSessionUser(
        await this.prisma.user.create({ data: { email, displayName, passwordHash } }),
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'EMAIL_TAKEN',
          message: 'An account with this email already exists',
        });
      }
      throw error;
    }
  }

  async login({ email, password }: LoginInput): Promise<SessionUser> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    const matches = await verify(user?.passwordHash ?? (await this.decoy), password);
    if (!user || !matches) {
      throw new UnauthorizedException({
        code: 'WRONG_CREDENTIALS',
        message: 'Email or password is wrong',
      });
    }
    if (user.status !== 'active') {
      throw new ForbiddenException({
        code: 'ACCOUNT_DISABLED',
        message: 'This account is disabled',
      });
    }
    return toSessionUser(user);
  }
}
