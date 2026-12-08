import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/infra/prisma.service.js';
import { ValkeyService } from '../src/infra/valkey.service.js';

const asha = { displayName: 'Asha', email: 'asha@example.com', password: 'correct horse battery' };
const AUTH = '/api/v1/auth';

describe('auth', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });
  beforeEach(async () => {
    await prisma.user.deleteMany();
    const client = app.get(ValkeyService).client!;
    const keys = await client.keys('throttle:test:*');
    if (keys.length) await client.del(keys);
  });
  afterAll(async () => {
    await prisma?.user.deleteMany();
    await app?.close();
  });

  const post = (path: string, body: object = {}, cookie = '') =>
    request(app.getHttpServer()).post(`${AUTH}/${path}`).set('Cookie', cookie).send(body);
  const me = (cookie = '') => request(app.getHttpServer()).get(`${AUTH}/me`).set('Cookie', cookie);
  /** "name=value" of one cookie set by a response. */
  const cookie = (res: request.Response, name: string) => {
    const all = (res.headers['set-cookie'] ?? []) as unknown as string[];
    return all.find((c) => c.startsWith(`${name}=`))?.split(';')[0] ?? '';
  };

  it('registers, signs in and never exposes the password', async () => {
    const res = await post('register', asha).expect(201);
    expect(res.body.user).toMatchObject({ email: asha.email, displayName: 'Asha', role: 'user' });
    expect(res.text).not.toMatch(/password|argon2/i);
    for (const header of res.headers['set-cookie'] as unknown as string[]) {
      expect(header).toMatch(/HttpOnly/);
      expect(header).toMatch(/SameSite=Lax/);
    }
    await me(cookie(res, 'sh_access')).expect(200);
    const row = await prisma.user.findFirstOrThrow({ include: { refreshTokens: true } });
    expect(row.passwordHash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(cookie(res, 'sh_refresh')).not.toContain(row.refreshTokens[0]!.tokenHash);
  });

  it('ignores attempts to choose a role', async () => {
    const res = await post('register', { ...asha, role: 'admin' }).expect(201);
    expect(res.body.user.role).toBe('user');
  });

  it('rejects weak input and duplicate emails in any letter case', async () => {
    const weak = await post('register', { ...asha, password: 'short' }).expect(400);
    expect(weak.body.error.details[0].path).toBe('password');
    await post('register', asha).expect(201);
    const taken = await post('register', { ...asha, email: 'ASHA@example.com' }).expect(409);
    expect(taken.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await post('register', asha);
    await post('login', { email: 'Asha@Example.com', password: asha.password }).expect(200);
    const wrong = await post('login', { ...asha, password: 'nope' }).expect(401);
    const unknown = await post('login', { ...asha, email: 'x@example.com' }).expect(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it('protects private routes from guests and forged tokens', async () => {
    await me().expect(401);
    const none = Buffer.from('{"alg":"none"}').toString('base64url');
    await me(`sh_access=${none}.e30.`).expect(401);
  });

  it('refreshes a session and tolerates two tabs refreshing together', async () => {
    const old = cookie(await post('register', asha), 'sh_refresh');
    const both = await Promise.all([post('session', {}, old), post('session', {}, old)]);
    for (const res of both) {
      expect(res.body.user.email).toBe(asha.email);
      await me(cookie(res, 'sh_access')).expect(200);
    }
  });

  it('revokes the whole session when an old refresh token is replayed later', async () => {
    const old = cookie(await post('register', asha), 'sh_refresh');
    const current = cookie(await post('session', {}, old), 'sh_refresh');
    await prisma.refreshToken.updateMany({
      where: { revokedAt: { not: null } },
      data: { revokedAt: new Date(Date.now() - 60_000) },
    });
    expect((await post('session', {}, old)).body.user).toBeNull();
    expect((await post('session', {}, current)).body.user).toBeNull();
  });

  it('refuses expired refresh tokens', async () => {
    const token = cookie(await post('register', asha), 'sh_refresh');
    await prisma.refreshToken.updateMany({ data: { expiresAt: new Date(0) } });
    expect((await post('session', {}, token)).body.user).toBeNull();
  });

  it('signs out for good, on this device only', async () => {
    const first = cookie(await post('register', asha), 'sh_refresh');
    const second = cookie(await post('login', asha), 'sh_refresh');
    const out = await post('logout', {}, first).expect(204);
    expect(cookie(out, 'sh_access')).toBe('sh_access=');
    expect((await post('session', {}, first)).body.user).toBeNull();
    expect((await post('session', {}, second)).body.user).not.toBeNull();
  });

  it('locks suspended users out immediately', async () => {
    const res = await post('register', asha);
    await prisma.user.updateMany({ data: { status: 'suspended' } });
    await me(cookie(res, 'sh_access')).expect(401);
    expect((await post('session', {}, cookie(res, 'sh_refresh'))).body.user).toBeNull();
    await post('login', asha).expect(403);
  });

  it('blocks the sixth sign-in attempt within a minute, counted in Valkey', async () => {
    for (let i = 0; i < 5; i++) await post('login', { ...asha, password: 'nope' }).expect(401);
    await post('login', asha).expect(429);
    expect(await app.get(ValkeyService).client!.keys('throttle:test:*')).not.toHaveLength(0);
  });

  it('refuses writes from other websites', async () => {
    const evil = await post('login', asha).set('Origin', 'https://evil.example').expect(403);
    expect(evil.body.error.code).toBe('BAD_ORIGIN');
    const ours = process.env.WEB_ORIGINS!.split(',')[0]!;
    await post('login', asha).set('Origin', ours).expect(401);
  });
});
