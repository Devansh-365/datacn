import { after } from "next/server"
import { redis } from "@/lib/redis"

const allowed = new Set(["copy_install_command", "copy_prompt", "copy_code", "tool_used"])

/** Receives client events from lib/track.ts. Counts them in Upstash when configured, logs otherwise. */
export async function POST(request: Request) {
  let body: { name?: string; props?: Record<string, string | undefined> }
  try {
    body = JSON.parse(await request.text())
  } catch {
    return new Response(null, { status: 400 })
  }
  const name = body.name
  if (!name || !allowed.has(name)) return new Response(null, { status: 400 })
  const slug = body.props?.slug ?? body.props?.tool
  after(async () => {
    try {
      if (redis) {
        await redis.incr(`events:${name}`)
        if (slug) await redis.incr(`events:${name}:${slug.slice(0, 60)}`)
      } else if (process.env.NODE_ENV === "development") {
        console.log(`[analytics] ${name}${slug ? ` (${slug})` : ""}`)
      }
    } catch {
      // never fail the request over analytics
    }
  })
  return new Response(null, { status: 204 })
}
