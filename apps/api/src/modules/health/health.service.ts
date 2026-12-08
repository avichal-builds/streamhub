import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service.js';
import { StorageService } from '../../infra/storage.service.js';
import { ValkeyService } from '../../infra/valkey.service.js';

export type CheckStatus = 'up' | 'down' | 'off';
export interface HealthReport {
  status: 'ok' | 'degraded';
  checks: { database: CheckStatus; valkey: CheckStatus; storage: CheckStatus };
}

const CHECK_TIMEOUT_MS = 2000;

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly valkey: ValkeyService,
    private readonly storage: StorageService,
  ) {}

  async check(): Promise<HealthReport> {
    const { client } = this.valkey;
    const [database, valkey, storage] = await Promise.all([
      this.run('database', () => this.prisma.$queryRaw`SELECT 1`),
      client ? this.run('valkey', () => client.ping()) : ('off' as const),
      this.storage.enabled
        ? this.run('storage', (signal) => this.storage.checkBuckets(signal))
        : ('off' as const),
    ]);
    const checks = { database, valkey, storage };
    const healthy = Object.values(checks).every((status) => status !== 'down');
    return { status: healthy ? 'ok' : 'degraded', checks };
  }

  /** The reason for a failure goes to the log only; callers just see "down". */
  private async run(
    name: string,
    probe: (signal: AbortSignal) => PromiseLike<unknown>,
  ): Promise<CheckStatus> {
    const controller = new AbortController();
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`timed out after ${CHECK_TIMEOUT_MS}ms`));
        controller.abort();
      }, CHECK_TIMEOUT_MS);
    });
    try {
      await Promise.race([probe(controller.signal), timeout]);
      return 'up';
    } catch (error) {
      this.logger.warn(
        `${name} check failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 'down';
    } finally {
      clearTimeout(timer);
    }
  }
}
