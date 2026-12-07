import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StaleCache } from './stale-cache.js';

describe('StaleCache', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('shares one call between simultaneous and repeated requests', async () => {
    const cache = new StaleCache<number>(1000, 10);
    const load = vi.fn(async () => 1);
    await Promise.all([cache.get('a', load), cache.get('a', load)]);
    await cache.get('a', load);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('serves the old value when a reload fails, then recovers', async () => {
    const cache = new StaleCache<number>(1000, 10);
    const fail = async () => Promise.reject(new Error('down'));
    await cache.get('a', async () => 1);
    vi.advanceTimersByTime(1001);
    expect(await cache.get('a', fail)).toBe(1);
    expect(await cache.get('a', async () => 2)).toBe(2);
  });

  it('does not remember failures and stays within its size', async () => {
    const cache = new StaleCache<number>(1000, 2);
    await expect(cache.get('a', async () => Promise.reject(new Error('down')))).rejects.toThrow();
    for (const key of ['a', 'b', 'c']) await cache.get(key, async () => 1);
    const reload = vi.fn(async () => 2);
    expect(await cache.get('a', reload)).toBe(2);
    expect(reload).toHaveBeenCalled();
  });
});
