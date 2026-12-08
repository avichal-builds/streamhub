import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import request from 'supertest';
import { afterAll, expect, it } from 'vitest';
import { onlyThroughWebsite } from './website-proxy.js';

const secret = 's'.repeat(32);

@Module({})
class EmptyModule {}

const nest = await NestFactory.create<NestExpressApplication>(EmptyModule, { logger: false });
nest.use(onlyThroughWebsite(secret));
nest.use((req: Request, res: Response) => void res.send(req.ip));
await nest.init();
const app = nest.getHttpServer();
afterAll(() => nest.close());

it('refuses visitors who skip the website', async () => {
  await request(app).get('/api/v1/songs').set('x-client-ip', '1.2.3.4').expect(403);
  await request(app).get('/api/v1/songs').set('x-proxy-secret', 'wrong').expect(403);
});

it('uses the visitor address from the website', async () => {
  const res = await request(app)
    .get('/api/v1/songs')
    .set({ 'x-proxy-secret': secret, 'x-client-ip': '1.2.3.4' });
  expect(res.text).toBe('1.2.3.4');
});

it('keeps the liveness check open for the host', async () => {
  await request(app).get('/api/v1/health/live').expect(200);
});
