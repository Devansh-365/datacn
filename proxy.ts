import { NextResponse } from "next/server"
import type { NextFetchEvent, NextRequest } from "next/server"
import { redis } from "@/lib/redis"

/**
 * Counts registry installs. `npx shadcn add` fetches /r/<item>.json, so each hit on an item file is one
 * install (registry.json hits are catalog lookups, counted separately). The proxy fails open: an analytics
 * error never blocks the file. Requests answered from the CDN cache may skip the proxy, so counts are a
 * floor, which is the safe direction for the kill/pivot gate.
 */
export function proxy(request: NextRequest, event: NextFetchEvent) {
  try {
    const path = request.nextUrl.pathname
    if (redis && path.startsWith("/r/") && path.endsWith(".json")) {
      const item = path.slice(3, -5)
      const client = redis
      event.waitUntil(
        (async () => {
          await client.incr(`installs:${item}`)
          if (item !== "registry") await client.incr("installs:total")
        })().catch(() => {})
      )
    }
  } catch {
    // fail open
  }
  return NextResponse.next()
}

export const config = {
  matcher: "/r/:path*",
}
