import { randomUUID } from 'node:crypto';
import { ROLES } from '@streamhub/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env.js';
import { Role } from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/infra/prisma.service.js';

describe('database', () => {
  const prisma = new PrismaService(parseEnv(process.env));
  const user = { email: 'Asha@Example.com', passwordHash: 'x', displayName: 'Asha' };

  beforeEach(() => prisma.user.deleteMany());
  afterAll(async () => {
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('has the same roles as the shared package', () => {
    expect(Object.values(Role)).toEqual([...ROLES]);
  });

  it('creates users with safe defaults', async () => {
    expect(await prisma.user.create({ data: user })).toMatchObject({
      role: 'user',
      status: 'active',
    });
  });

  it('treats emails as case-insensitive', async () => {
    await prisma.user.create({ data: user });
    expect(await prisma.user.findUnique({ where: { email: 'asha@example.com' } })).not.toBeNull();
    await expect(
      prisma.user.create({ data: { ...user, email: 'ASHA@EXAMPLE.COM' } }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('deletes refresh tokens together with their user', async () => {
    const { id } = await prisma.user.create({
      data: {
        ...user,
        refreshTokens: {
          create: { tokenHash: randomUUID(), familyId: randomUUID(), expiresAt: new Date() },
        },
      },
    });
    await prisma.user.delete({ where: { id } });
    expect(await prisma.refreshToken.count({ where: { userId: id } })).toBe(0);
  });
});
