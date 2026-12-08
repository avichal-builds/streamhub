import { type ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import type { Redis } from 'ioredis';

// Count the hit and start the window in one step, so a counter can never live forever.
const HIT = `
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return { hits, redis.call('PTTL', KEYS[1]) }`;

/** Rate-limit counters that survive restarts. Counts in memory while Valkey is unreachable or turned off. */
export class ValkeyThrottlerStorage implements ThrottlerStorage {
  private readonly fallback = new ThrottlerStorageService();

  constructor(
    private readonly client: Redis | null,
    private readonly prefix: string,
  ) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    name: string,
  ): ReturnType<ThrottlerStorage['increment']> {
    if (this.client?.status === 'ready') {
      try {
        const reply = await this.client.eval(HIT, 1, `${this.prefix}${name}:${key}`, ttl);
        const [totalHits, remaining] = reply as [number, number];
        const seconds = Math.ceil(remaining / 1000);
        return {
          totalHits,
          timeToExpire: seconds,
          isBlocked: totalHits > limit,
          timeToBlockExpire: seconds,
        };
      } catch {
        // The connection dropped mid-command; ValkeyService logs it.
      }
    }
    return this.fallback.increment(key, ttl, limit, blockDuration, name);
  }

  /** Called by Nest on shutdown through the throttler module's provider. */
  onApplicationShutdown(): void {
    this.fallback.onApplicationShutdown();
  }
}
