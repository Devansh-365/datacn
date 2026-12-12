"use client"

import * as React from "react"
import { LogViewer } from "@/registry/datacn/ui/log-viewer"
import type { LogLine } from "@/registry/datacn/ui/log-viewer"
import { Button } from "@/components/ui/button"
import fixture from "@/content/fixtures/logs.json"

const FIXTURE_LINES = fixture as LogLine[]

const EXTRA_LINES: LogLine[] = [
  { timestamp: new Date().toISOString(), level: "debug", message: "GET https://example.com/products/1001 via proxy us-dc-07 [200] 92ms" },
  { timestamp: new Date().toISOString(), level: "info",  message: "Checkpoint: 1050 requests done, 150 pending, rate 109 req/min." },
  { timestamp: new Date().toISOString(), level: "warn",  message: "Slow response: https://example.com/products/1055 took 3200ms" },
  { timestamp: new Date().toISOString(), level: "debug", message: "\x1b[32mGET\x1b[0m https://example.com/products/1060 \x1b[33m[200]\x1b[0m 110ms" },
  { timestamp: new Date().toISOString(), level: "error", message: "HTTP 429 on https://example.com/products/1070: rate limited, retry queued" },
  { timestamp: new Date().toISOString(), level: "info",  message: "Checkpoint: 1100 requests done, 100 pending, rate 112 req/min." },
  { timestamp: new Date().toISOString(), level: "debug", message: "Flushing dataset buffer: 42 items" },
  { timestamp: new Date().toISOString(), level: "info",  message: "Actor finished. 1272 items. 12 failed. Duration: 877s." },
]

export default function LogViewerDemo() {
  const [lines, setLines] = React.useState<LogLine[]>(FIXTURE_LINES.slice(0, 10))
  const [streaming, setStreaming] = React.useState(true)
  const srcIdx = React.useRef(10)
  const [exhausted, setExhausted] = React.useState(false)
  const intervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null)

  const pushLine = React.useCallback(() => {
    const all = [...FIXTURE_LINES, ...EXTRA_LINES]
    if (srcIdx.current >= all.length) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      setStreaming(false)
      setExhausted(true)
      return
    }
    const next = { ...all[srcIdx.current], timestamp: new Date().toISOString() }
    srcIdx.current++
    setLines((prev) => [...prev, next])
  }, [])

  React.useEffect(() => {
    if (streaming) {
      intervalRef.current = setInterval(pushLine, 700)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [streaming, pushLine])

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setStreaming((s) => !s)}
          disabled={!streaming && exhausted}
        >
          {streaming ? "Pause stream" : "Resume stream"}
        </Button>
        <span className="text-[12px] text-muted-foreground">
          {streaming ? `Streaming... (${lines.length} lines)` : `Paused at ${lines.length} lines`}
        </span>
      </div>
      <LogViewer
        lines={lines}
        className="h-[400px]"
        follow
      />
    </div>
  )
}
