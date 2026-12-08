import { randomUUID } from 'node:crypto';
import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { ErrorFilter } from './common/error.filter.js';
import { OriginGuard } from './common/origin.guard.js';
import { ValkeyThrottlerStorage } from './common/valkey-throttler.storage.js';
import { ENV, type Env } from './config/env.js';
import { InfraModule } from './infra/infra.module.js';
import { ValkeyService } from './infra/valkey.service.js';
import { AuthGuard } from './modules/auth/auth.guard.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { HistoryModule } from './modules/history/history.module.js';
import { LibraryModule } from './modules/library/library.module.js';
import { MusicModule } from './modules/music/music.module.js';
import { SongsModule } from './modules/songs/songs.module.js';

@Module({
  imports: [
    InfraModule,
    LoggerModule.forRootAsync({
      inject: [ENV],
      useFactory: (env: Env) => ({
        pinoHttp: {
          level: env.LOG_LEVEL,
          genReqId: (_req, res) => {
            const id = randomUUID();
            res.setHeader('x-request-id', id);
            return id;
          },
          redact: [
            'req.headers["x-proxy-secret"]',
            'req.headers.authorization',
            'req.headers.cookie',
            'res.headers["set-cookie"]',
          ],
          transport:
            env.NODE_ENV === 'development'
              ? { target: 'pino-pretty', options: { singleLine: true } }
              : undefined,
        },
      }),
    }),
    // Default limit per IP. Sign-in and sign-up set stricter limits of their own.
    ThrottlerModule.forRootAsync({
      inject: [ValkeyService, ENV],
      useFactory: (valkey: ValkeyService, env: Env) => ({
        throttlers: [{ ttl: 60_000, limit: 120 }],
        errorMessage: 'Too many requests. Try again in a minute.',
        storage: new ValkeyThrottlerStorage(valkey.client, `throttle:${env.NODE_ENV}:`),
      }),
    }),
    AuthModule,
    HealthModule,
    HistoryModule,
    LibraryModule,
    MusicModule,
    SongsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: ErrorFilter },
    // Guards run in this order.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
