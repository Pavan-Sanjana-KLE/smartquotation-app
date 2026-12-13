type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

export function createTtlCache<T>(ttlMs: number) {
  let entry: CacheEntry<T> | null = null;
  let inflight: Promise<T> | null = null;

  return {
    get(): T | undefined {
      if (entry && entry.expiresAt > Date.now()) return entry.value;
      return undefined;
    },
    async wrap(loader: () => Promise<T>): Promise<T> {
      const cached = this.get();
      if (cached !== undefined) return cached;
      if (inflight) return inflight;

      inflight = loader()
        .then((value) => {
          entry = { value, expiresAt: Date.now() + ttlMs };
          inflight = null;
          return value;
        })
        .catch((error) => {
          inflight = null;
          throw error;
        });

      return inflight;
    },
    clear() {
      entry = null;
      inflight = null;
    },
  };
}
