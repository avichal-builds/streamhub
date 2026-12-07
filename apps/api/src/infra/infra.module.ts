import { Global, Module } from '@nestjs/common';
import { ENV, parseEnv } from '../config/env.js';
import { PrismaService } from './prisma.service.js';
import { StorageService } from './storage.service.js';
import { ValkeyService } from './valkey.service.js';

/** Validated config plus database, cache/queue and object-storage clients for every module. */
@Global()
@Module({
  providers: [
    { provide: ENV, useFactory: () => parseEnv(process.env) },
    PrismaService,
    ValkeyService,
    StorageService,
  ],
  exports: [ENV, PrismaService, ValkeyService, StorageService],
})
export class InfraModule {}
