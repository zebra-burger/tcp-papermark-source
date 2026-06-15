import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL as string,
  token: process.env.UPSTASH_REDIS_REST_TOKEN as string,
});

// Whether a dedicated Upstash Redis instance is configured for the tus upload
// locker. When false (e.g. self-hosted without Upstash), the tus routes fall
// back to tus's in-memory locker instead of constructing a broken Redis client
// that would fail on first use. In-memory is correct for a single app instance.
export const hasLockerRedis =
  !!process.env.UPSTASH_REDIS_REST_LOCKER_URL &&
  !!process.env.UPSTASH_REDIS_REST_LOCKER_TOKEN;

export const lockerRedisClient = new Redis({
  url: process.env.UPSTASH_REDIS_REST_LOCKER_URL as string,
  token: process.env.UPSTASH_REDIS_REST_LOCKER_TOKEN as string,
});

// No-op ratelimiter returned when Upstash is not configured — allows all requests.
const noopRatelimiter = {
  limit: async (_identifier: string) => ({
    success: true,
    limit: 0,
    remaining: 0,
    reset: 0,
    pending: Promise.resolve(),
  }),
};

// Create a new ratelimiter, that allows 10 requests per 10 seconds by default
export const ratelimit = (
  requests: number = 10,
  seconds:
    | `${number} ms`
    | `${number} s`
    | `${number} m`
    | `${number} h`
    | `${number} d` = "10 s",
) => {
  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    !process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    return noopRatelimiter;
  }
  return new Ratelimit({
    redis: redis,
    limiter: Ratelimit.slidingWindow(requests, seconds),
    analytics: true,
    prefix: "papermark",
  });
};
