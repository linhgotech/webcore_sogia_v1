import Redis from 'ioredis';

export interface CacheMultiPipeline {
  zremrangebyscore(key: string, min: number | string, max: number | string): this;
  zadd(key: string, score: number | string, member: string): this;
  zcard(key: string): this;
  expire(key: string, seconds: number): this;
  exec(): Promise<Array<[Error | null, unknown]> | null>;
}

export interface CacheClient {
  readonly mode: 'redis' | 'memory-fallback';
  get(key: string): Promise<string | null>;
  set(key: string, value: string, expiryMode?: 'EX', ttlSeconds?: number): Promise<unknown>;
  ping(): Promise<string>;
  multi(): CacheMultiPipeline;
}

class InMemoryCacheClient implements CacheClient {
  public readonly mode = 'memory-fallback' as const;
  private readonly kv = new Map<string, { value: string; expiresAt: number }>();
  private readonly zsets = new Map<string, { members: Map<string, number>; expiresAt: number }>();

  async get(key: string): Promise<string | null> {
    const entry = this.kv.get(key);
    if (!entry) return null;
    if (entry.expiresAt > 0 && entry.expiresAt <= Date.now()) {
      this.kv.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, expiryMode?: 'EX', ttlSeconds?: number): Promise<string> {
    const expiresAt =
      expiryMode === 'EX' && typeof ttlSeconds === 'number'
        ? Date.now() + ttlSeconds * 1000
        : 0;
    if (this.kv.size > 5000) {
      const oldestKey = this.kv.keys().next().value;
      if (oldestKey) this.kv.delete(oldestKey);
    }
    this.kv.set(key, { value, expiresAt });
    return 'OK';
  }

  async ping(): Promise<string> {
    return 'PONG';
  }

  multi(): CacheMultiPipeline {
    const ops: Array<() => unknown> = [];
    const pipeline: CacheMultiPipeline = {
      zremrangebyscore: (key, min, max) => {
        ops.push(() => {
          const zset = this.getOrInitZset(key);
          const minNum = Number(min);
          const maxNum = Number(max);
          for (const [m, score] of zset.members.entries()) {
            if (score >= minNum && score <= maxNum) {
              zset.members.delete(m);
            }
          }
          return 1;
        });
        return pipeline;
      },
      zadd: (key, score, member) => {
        ops.push(() => {
          const zset = this.getOrInitZset(key);
          zset.members.set(member, Number(score));
          return 1;
        });
        return pipeline;
      },
      zcard: (key) => {
        ops.push(() => {
          const zset = this.getOrInitZset(key);
          return zset.members.size;
        });
        return pipeline;
      },
      expire: (key, seconds) => {
        ops.push(() => {
          const zset = this.zsets.get(key);
          if (zset) zset.expiresAt = Date.now() + seconds * 1000;
          return 1;
        });
        return pipeline;
      },
      exec: async () => {
        return ops.map((fn) => [null, fn()]);
      },
    };
    return pipeline;
  }

  private getOrInitZset(key: string) {
    const existing = this.zsets.get(key);
    if (existing && (existing.expiresAt === 0 || existing.expiresAt > Date.now())) {
      return existing;
    }
    if (this.zsets.size > 5000) {
      const oldestKey = this.zsets.keys().next().value;
      if (oldestKey) this.zsets.delete(oldestKey);
    }
    const fresh = { members: new Map<string, number>(), expiresAt: 0 };
    this.zsets.set(key, fresh);
    return fresh;
  }
}

export function createCacheClient(): CacheClient {
  const redisUrl = process.env.REDIS_URL?.trim();
  if (!redisUrl) {
    return new InMemoryCacheClient();
  }

  const client = new Redis(redisUrl, {
    tls: redisUrl.startsWith('rediss://') ? { rejectUnauthorized: true } : undefined,
    maxRetriesPerRequest: 3,
    enableReadyCheck: false,
  });

  return {
    mode: 'redis',
    get: (key) => client.get(key),
    set: (key, value, expiryMode, ttlSeconds) =>
      expiryMode === 'EX' && typeof ttlSeconds === 'number'
        ? client.set(key, value, 'EX', ttlSeconds)
        : client.set(key, value),
    ping: () => client.ping(),
    multi: () => client.multi() as unknown as CacheMultiPipeline,
  };
}
