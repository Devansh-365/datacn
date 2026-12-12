"use client"

import * as React from "react"
import { CrawlProgress } from "@/registry/datacn/ui/crawl-progress"
import type { CrawlStats } from "@/registry/datacn/ui/crawl-progress"
import { Button } from "@/components/ui/button"

const TOTAL = 1200
const RATE_BASE = 108

function makeStats(handled: number, startedAt: Date, history: number[]): CrawlStats {
  const ratePerMinute = history.length > 0 ? history[history.length - 1] : RATE_BASE
  return {
    handled,
    total: TOTAL,
    queued: Math.max(0, TOTAL - handled),
    failed: Math.round(handled * 0.009),
    retries: Math.round(handled * 0.018),
    startedAt,
    ratePerMinute,
  }
}

export default function CrawlProgressDemo() {
  const [handled, setHandled] = React.useState(0)
  const [running, setRunning] = React.useState(true)
  const [history, setHistory] = React.useState<number[]>([])
  const [startedAt, setStartedAt] = React.useState(() => new Date())
  const intervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null)

  const tick = React.useCallback(() => {
    setHandled((prev) => {
      if (prev >= TOTAL) {
        if (intervalRef.current) clearInterval(intervalRef.current)
        setRunning(false)
        return TOTAL
      }
      const step = Math.round(RATE_BASE / 10 + (Math.random() * 20 - 10))
      return Math.min(prev + step, TOTAL)
    })
    setHistory((prev) => {
      const rate = +(RATE_BASE + (Math.random() * 20 - 10)).toFixed(1)
      return [...prev.slice(-40), rate]
    })
  }, [])

  React.useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(tick, 600)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [running, tick])

  const stats = makeStats(handled, startedAt, history)
  const done = handled >= TOTAL

  const reset = () => {
    setHandled(0)
    setHistory([])
    setStartedAt(new Date())
    setRunning(true)
  }

  return (
    <div className="flex flex-col gap-4 p-4 max-w-lg">
      <div className="rounded-lg border bg-card p-4">
        <CrawlProgress stats={stats} history={history} />
      </div>
      <div className="flex gap-2">
        {done ? (
          <Button size="sm" onClick={reset}>Restart</Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setRunning((r) => !r)}>
            {running ? "Pause" : "Resume"}
          </Button>
        )}
        {!done && (
          <span className="self-center text-[12px] text-muted-foreground">
            {running ? "Crawl running..." : "Paused"}
          </span>
        )}
        {done && (
          <span className="self-center text-[12px] text-success">Complete</span>
        )}
      </div>
    </div>
  )
}
