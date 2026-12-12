import { Redis } from "@upstash/redis"

/** Upstash Redis client, or null when UPSTASH_REDIS_REST_URL / _TOKEN are not set (local dev). */
export const redis: Redis | null = (() => {
  try {
    return Redis.fromEnv()
  } catch {
    return null
  }
})()
