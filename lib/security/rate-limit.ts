import { logServerError } from "@/lib/security/logger";

export interface RateLimitOptions {
  key: string;
  identifier: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

const MAX_IN_MEMORY_KEYS = 10_000;
const memoryStore = new Map<string, number[]>();

export function getClientIp(headersList: Headers): string {
  const forwardedFor = headersList.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = headersList.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
}

function pruneMemoryStore(windowMs: number, now: number): void {
  if (memoryStore.size <= MAX_IN_MEMORY_KEYS) {
    return;
  }

  const cutoff = now - windowMs;
  for (const [entryKey, timestamps] of memoryStore.entries()) {
    const valid = timestamps.filter((ts) => ts > cutoff);
    if (valid.length === 0) {
      memoryStore.delete(entryKey);
    } else {
      memoryStore.set(entryKey, valid);
    }
  }
}

function slidingWindowMemory(
  compositeKey: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  pruneMemoryStore(windowMs, now);

  const existing = memoryStore.get(compositeKey) ?? [];
  const activeTimestamps = existing.filter((ts) => ts > windowStart);

  if (activeTimestamps.length >= limit) {
    const oldestActive = activeTimestamps[0] ?? now;
    const resetAt = oldestActive + windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    memoryStore.set(compositeKey, activeTimestamps);

    return {
      success: false,
      limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds,
    };
  }

  activeTimestamps.push(now);
  memoryStore.set(compositeKey, activeTimestamps);

  const oldestActive = activeTimestamps[0] ?? now;
  const resetAt = oldestActive + windowMs;

  return {
    success: true,
    limit,
    remaining: Math.max(0, limit - activeTimestamps.length),
    resetAt,
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
  };
}

async function slidingWindowUpstash(
  compositeKey: string,
  limit: number,
  windowMs: number,
  redisUrl: string,
  redisToken: string
): Promise<RateLimitResult | null> {
  const now = Date.now();
  const windowStart = now - windowMs;
  const member = `${now}-${Math.random().toString(36).slice(2, 10)}`;
  const endpoint = `${redisUrl.replace(/\/+$/, "")}/pipeline`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["ZREMRANGEBYSCORE", compositeKey, 0, windowStart],
        ["ZCARD", compositeKey],
        ["ZADD", compositeKey, now, member],
        ["PEXPIRE", compositeKey, windowMs],
      ]),
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as Array<{ result?: unknown }>;
    const currentCount = Number(payload?.[1]?.result ?? 0);

    if (Number.isNaN(currentCount)) {
      return null;
    }

    if (currentCount >= limit) {
      await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${redisToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([["ZREM", compositeKey, member]]),
        cache: "no-store",
      }).catch(() => undefined);

      const resetAt = now + windowMs;
      return {
        success: false,
        limit,
        remaining: 0,
        resetAt,
        retryAfterSeconds: Math.max(1, Math.ceil(windowMs / 1000)),
      };
    }

    const resetAt = now + windowMs;
    return {
      success: true,
      limit,
      remaining: Math.max(0, limit - (currentCount + 1)),
      resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil(windowMs / 1000)),
    };
  } catch (error) {
    logServerError("rateLimit.upstash", error);
    return null;
  }
}

export async function rateLimit(
  options: RateLimitOptions
): Promise<RateLimitResult> {
  const safeIdentifier = options.identifier.replace(/[^a-zA-Z0-9.:_-]/g, "_");
  const compositeKey = `rl:${options.key}:${safeIdentifier}`;

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken) {
    const redisResult = await slidingWindowUpstash(
      compositeKey,
      options.limit,
      options.windowMs,
      redisUrl,
      redisToken
    );

    if (redisResult) {
      return redisResult;
    }
  }

  return slidingWindowMemory(compositeKey, options.limit, options.windowMs);
}

export function createRateLimitHeaders(result: RateLimitResult): Headers {
  const headers = new Headers();
  headers.set("X-RateLimit-Limit", String(result.limit));
  headers.set("X-RateLimit-Remaining", String(result.remaining));
  headers.set("X-RateLimit-Reset", String(Math.ceil(result.resetAt / 1000)));
  if (!result.success) {
    headers.set("Retry-After", String(result.retryAfterSeconds));
  }
  return headers;
}
