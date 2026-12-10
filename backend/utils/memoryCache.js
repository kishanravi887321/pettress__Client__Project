// I am using this approach because I have only the single client.

export class MemoryCache {
  constructor({
    maxEntries = 500,
    ttlMs = 5 * 60 * 1000,
    log = true,
    logger = console.info,
  } = {}) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
    this.log = log;
    this.logger = logger;
    this.store = new Map();
    this.inFlight = new Map();
    this.hits = 0;
    this.misses = 0;
  }

  get(key) {
    const start = performance.now();
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);

    const value = structuredClone(entry.value);
    this.hits += 1;

    if (this.log) {
      const elapsedMs = performance.now() - start;
      this.logger(
        `[CACHE HIT] ${key} | latency=${elapsedMs.toFixed(3)}ms | hits=${this.hits} misses=${this.misses}`,
      );
    }

    return value;
  }

  set(key, value) {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value: structuredClone(value),
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  async getOrSet(key, loader) {
    const cached = this.get(key);
    if (cached !== undefined) {
      return cached;
    }

    if (this.inFlight.has(key)) {
      const start = performance.now();
      const value = structuredClone(await this.inFlight.get(key));
      this.hits += 1;
      if (this.log) {
        const elapsedMs = performance.now() - start;
        this.logger(
          `[CACHE HIT (coalesced)] ${key} | latency=${elapsedMs.toFixed(3)}ms | hits=${this.hits} misses=${this.misses}`,
        );
      }
      return value;
    }

    const start = performance.now();
    const promise = (async () => {
      const fresh = await loader();
      this.set(key, fresh);
      return fresh;
    })();

    this.inFlight.set(key, promise);
    try {
      const result = structuredClone(await promise);
      this.misses += 1;
      if (this.log) {
        const elapsedMs = performance.now() - start;
        this.logger(
          `[CACHE MISS] ${key} | latency=${elapsedMs.toFixed(3)}ms (fetched from DB) | hits=${this.hits} misses=${this.misses}`,
        );
      }
      return result;
    } finally {
      this.inFlight.delete(key);
    }
  }

  invalidatePrefix(prefix) {
    let cleared = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        cleared += 1;
      }
    }

    if (this.log && cleared > 0) {
      this.logger(`[CACHE INVALIDATE] ${prefix}* | cleared=${cleared}`);
    }

    return cleared;
  }

  clear() {
    this.store.clear();
    this.inFlight.clear();
  }

  getStats() {
    const total = this.hits + this.misses;
    return {
      size: this.store.size,
      maxEntries: this.maxEntries,
      ttlMs: this.ttlMs,
      hits: this.hits,
      misses: this.misses,
      hitRate: total === 0 ? 0 : Number(((this.hits / total) * 100).toFixed(2)),
    };
  }
}

export const appCache = new MemoryCache({
  maxEntries: 500,
  ttlMs: 5 * 60 * 1000,
});
