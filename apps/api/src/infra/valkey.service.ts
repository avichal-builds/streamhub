import { Inject, Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { ENV, type Env } from '../config/env.js';

@Injectable()
export class ValkeyService implements OnModuleDestroy {
  private readonly logger = new Logger(ValkeyService.name);
  /** Null when VALKEY_URL is empty. */
  readonly client: Redis | null;

  constructor(@Inject(ENV) env: Env) {
    this.client = null;
    if (!env.VALKEY_URL) return;
    this.client = new Redis(env.VALKEY_URL, { maxRetriesPerRequest: 1 });
    // Without a listener, a lost connection would be an unhandled error event.
    this.client.on('error', (error: Error) => this.logger.warn(`Valkey: ${error.message}`));
  }

  onModuleDestroy(): void {
    this.client?.disconnect();
  }
}
