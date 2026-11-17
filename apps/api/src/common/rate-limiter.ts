import crypto from 'node:crypto';
import type { CacheClient } from './redis-client';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAfterSeconds: number;
}

export class SlidingWindowRateLimiter {
  constructor(private readonly redis: CacheClient) {}

  async consume(
    scopeKey: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<RateLimitResult> {
    const nowMs = Date.now();
    const windowStartMs = nowMs - windowSeconds * 1000;
    const key = `sg:rl:${scopeKey}`;
    const member = `${nowMs}:${crypto.randomUUID()}`;

    const pipeline = this.redis.multi();
    pipeline.zremrangebyscore(key, 0, windowStartMs);
    pipeline.zadd(key, nowMs, member);
    pipeline.zcard(key);
    pipeline.expire(key, windowSeconds);

    const results = await pipeline.exec();
    const currentCount = Number(results?.[2]?.[1] ?? 0);

    return {
      allowed: currentCount <= maxRequests,
      remaining: Math.max(0, maxRequests - currentCount),
      resetAfterSeconds: windowSeconds,
    };
  }
}

export function hashClientIp(ip: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(ip).digest('hex');
}
