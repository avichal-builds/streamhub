import { Body, Controller, Get, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AppModule } from '../src/app.module.js';
import { ZodValidationPipe } from '../src/common/zod-validation.pipe.js';
import { configureApp } from '../src/configure-app.js';
import { Public } from '../src/modules/auth/auth.decorators.js';
import { StorageService } from '../src/infra/storage.service.js';

const schema = z.object({ name: z.string().min(2) });

@Public()
@Controller('probe')
class ProbeController {
  @Post()
  echo(@Body(new ZodValidationPipe(schema)) body: z.infer<typeof schema>) {
    return body;
  }

  @Get('crash')
  crash() {
    throw new Error('secret internal detail');
  }
}

describe('API', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ProbeController],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app?.close());

  it('reports every dependency as up', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body).toEqual({
      status: 'ok',
      checks: { database: 'up', valkey: 'up', storage: 'up' },
    });
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('returns 503 without the reason when a dependency is down', async () => {
    vi.spyOn(app.get(StorageService), 'checkBuckets').mockRejectedValue(new Error('secret host'));
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(503);
    expect(res.body.checks).toEqual({ database: 'up', valkey: 'up', storage: 'down' });
    expect(res.text).not.toContain('secret');
  });

  it('answers the liveness probe', () =>
    request(app.getHttpServer()).get('/api/v1/health/live').expect(200, { status: 'ok' }));

  it('uses the standard error shape for unknown routes', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/nope').expect(404);
    expect(res.body.error).toMatchObject({ code: 'NOT_FOUND', requestId: expect.any(String) });
  });

  it('rejects invalid input with field details', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/probe')
      .send({ name: 'a' })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].path).toBe('name');
  });

  it('answers malformed JSON with 400, not 500', () =>
    request(app.getHttpServer()).post('/api/v1/probe').type('json').send('{"name":').expect(400));

  it('hides internal error messages', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/probe/crash').expect(500);
    expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    expect(res.text).not.toContain('secret');
  });

  it('allows only configured browser origins', async () => {
    const from = (origin: string) =>
      request(app.getHttpServer()).get('/api/v1/health/live').set('Origin', origin);
    expect((await from('https://evil.example')).headers['access-control-allow-origin']).toBe(
      undefined,
    );
    const origin = process.env.WEB_ORIGINS!.split(',')[0]!;
    expect((await from(origin)).headers['access-control-allow-origin']).toBe(origin);
  });
});
