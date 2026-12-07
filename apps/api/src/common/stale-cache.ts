interface Entry<T> {
  value: Promise<T>;
  loadedAt: number;
}

/**
 * Small in-memory cache for external APIs. Simultaneous requests share one call, and the last good
 * value is served when a reload fails. Bounded, so arbitrary search terms cannot fill the memory.
 */
export class StaleCache<T> {
  private readonly entries = new Map<string, Entry<T>>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries: number,
  ) {}

  async get(key: string, load: () => Promise<T>): Promise<T> {
    const known = this.entries.get(key);
    if (known && Date.now() - known.loadedAt < this.ttlMs) return known.value;

    const entry: Entry<T> = { value: load(), loadedAt: Date.now() };
    // Re-inserting moves the key to the end, so the first key is always the oldest.
    this.entries.delete(key);
    this.entries.set(key, entry);
    if (this.entries.size > this.maxEntries) {
      this.entries.delete(this.entries.keys().next().value!);
    }
    try {
      return await entry.value;
    } catch (error) {
      if (this.entries.get(key) === entry) {
        this.entries.delete(key);
        // Keep the old value, already expired, so the next request tries again.
        if (known) this.entries.set(key, known);
      }
      if (known) return known.value;
      throw error;
    }
  }
}
