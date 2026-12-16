"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

export interface CrawlStats {
  /** Number of requests handled so far. */
  handled: number
  /** Total number of requests (optional; if unknown, progress bar is indeterminate). */
  total?: number
  /** Requests currently waiting in the queue. */
  queued: number
  /** Number of failed requests. */
  failed: number
  /** Number of retried requests. */
  retries?: number
  /** When the crawl started. */
  startedAt: Date | string
  /** Current throughput in requests per minute. */
  ratePerMinute?: number
}

export interface CrawlProgressProps {
  stats: CrawlStats
  /**
   * Array of historical throughput samples (requests/min) for the sparkline.
   * Pass an empty array or omit to hide the sparkline.
   */
  history?: number[]
  /** Show a loading skeleton instead of content. Default false. */
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function CrawlProgressSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="crawl-progress-skeleton"
      className={cn("flex flex-col gap-3", className)}
    >
      <span className="sr-only">Loading crawl progress...</span>
      {/* Hero stat row */}
      <div className="flex items-baseline gap-2">
        <Skeleton className="h-7 w-20 rounded-sm" />
        <Skeleton className="h-4 w-16 rounded-sm opacity-60" />
        <Skeleton className="ml-auto h-4 w-12 rounded-sm opacity-60" />
      </div>
      {/* Progress bar */}
      <Skeleton className="h-1.5 w-full rounded-full" />
      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
        {[48, 56, 40, 52, 44, 60].map((w, i) => (
          <div key={i} className="flex flex-col gap-0.5">
            <Skeleton className="h-3 w-14 rounded-sm opacity-60" />
            <Skeleton className="h-4 rounded-sm" style={{ width: w }} />
          </div>
        ))}
      </div>
    </div>
  )
}

function formatDuration(ms: number): string {
  if (ms < 0) return "0s"
  const s = Math.floor(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const rem = s % 60
  if (m < 60) return rem > 0 ? `${m}m ${rem}s` : `${m}m`
  const h = Math.floor(m / 60)
  const remM = m % 60
  return remM > 0 ? `${h}h ${remM}m` : `${h}h`
}

function formatEta(seconds: number): string {
  if (!isFinite(seconds) || seconds <= 0) return "..."
  return formatDuration(seconds * 1000)
}

/** Full-width SVG sparkline. */
function Sparkline({ data, height = 28, className }: { data: number[]; height?: number; className?: string }) {
  if (data.length < 2) return null

  const W = 300 // logical width for coordinate math
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1

  const xs = data.map((_, i) => (i / (data.length - 1)) * W)
  const ys = data.map((v) => height - ((v - min) / range) * (height - 4) - 2)

  const d = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(" ")
  const area = `${d} L${W},${height} L0,${height} Z`

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 ${W} ${height}`}
      preserveAspectRatio="none"
      aria-hidden
      className={className}
    >
      <path d={area} className="fill-brand/10" />
      <path d={d} className="fill-none stroke-brand stroke-[1.5]" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

function StatCell({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="font-mono text-[13px] text-foreground tabular-nums">{value}</span>
    </div>
  )
}

const NOW_TICK_MS = 1_000

// Current time for relative labels. Null during server render and hydration, so
// the first client render matches the server; then it ticks on an interval.
let nowSnapshot = 0
function subscribeNow(onChange: () => void) {
  const id = setInterval(() => {
    nowSnapshot = Date.now()
    onChange()
  }, NOW_TICK_MS)
  return () => clearInterval(id)
}
function getNow() {
  if (nowSnapshot === 0) nowSnapshot = Date.now()
  return nowSnapshot
}
function getServerNow() {
  return null
}
function useNow(): number | null {
  return React.useSyncExternalStore(subscribeNow, getNow, getServerNow)
}

export function CrawlProgress({ stats, history = [], loading = false, className }: CrawlProgressProps) {
  const { handled, total, queued, failed, retries, startedAt, ratePerMinute } = stats

  const startMs = (startedAt instanceof Date ? startedAt : new Date(startedAt)).getTime()
  const now = useNow()
  const elapsedMs = now === null ? null : Math.max(0, now - startMs)

  if (loading) {
    return <CrawlProgressSkeleton className={className} />
  }

  const pct = total && total > 0 ? Math.min((handled / total) * 100, 100) : null
  const remaining = total ? total - handled : null
  const etaSecs = remaining != null && ratePerMinute && ratePerMinute > 0
    ? (remaining / ratePerMinute) * 60
    : null

  const done = total != null && handled >= total
  const succeeded = Math.max(0, handled - failed)
  const succeededPct = total && total > 0 ? Math.min((succeeded / total) * 100, 100) : null
  const failedPct   = total && total > 0 ? Math.min((failed   / total) * 100, 100) : null

  return (
    <div data-slot="crawl-progress" className={cn("flex flex-col gap-3", className)}>

      {/* Hero: focal stat row */}
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-[26px] font-semibold text-foreground tabular-nums leading-none">
          {handled.toLocaleString()}
        </span>
        {total != null && (
          <span className="font-mono text-[13px] text-muted-foreground tabular-nums">
            / {total.toLocaleString()}
          </span>
        )}
        {done ? (
          <span className="ml-auto text-[13px] font-medium text-success">Complete</span>
        ) : (
          <span className="ml-auto font-mono text-[12px] text-muted-foreground tabular-nums">
            {pct != null ? `${Math.round(pct)}%` : "Running"}
          </span>
        )}
      </div>

      {/* Segmented progress bar */}
      {total != null ? (
        <div
          role="progressbar"
          aria-valuenow={handled}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuetext={
            pct != null
              ? `${Math.round(pct)}%, ${handled.toLocaleString()} of ${total.toLocaleString()} requests`
              : `${handled.toLocaleString()} requests handled`
          }
          aria-label="Crawl progress"
          className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          {/* Succeeded segment */}
          {succeededPct != null && succeededPct > 0 && (
            <div
              className={cn(
                "h-full transition-[width] duration-300",
                done ? "bg-success" : "bg-brand"
              )}
              style={{ width: `${succeededPct}%` }}
            />
          )}
          {/* Failed segment */}
          {failedPct != null && failedPct > 0 && (
            <div
              className="h-full bg-error transition-[width] duration-300"
              style={{ width: `${failedPct}%` }}
            />
          )}
        </div>
      ) : (
        /* Indeterminate */
        <div
          role="progressbar"
          aria-valuenow={handled}
          aria-valuemin={0}
          aria-label="Crawl progress"
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full w-1/3 animate-[indeterminate_1.5s_ease-in-out_infinite] rounded-full bg-brand" />
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
        <StatCell label="Handled" value={handled.toLocaleString()} />
        {total != null && <StatCell label="Total" value={total.toLocaleString()} />}
        <StatCell label="Queued" value={queued.toLocaleString()} />
        <StatCell
          label="Failed"
          value={
            <span className={failed > 0 ? "text-error" : undefined}>{failed.toLocaleString()}</span>
          }
        />
        {retries != null && <StatCell label="Retries" value={retries.toLocaleString()} />}
        <StatCell label="Elapsed" value={elapsedMs === null ? "-" : formatDuration(elapsedMs)} />
        {ratePerMinute != null && (
          <StatCell label="Rate" value={`${ratePerMinute.toFixed(1)}/min`} />
        )}
        {etaSecs != null && !done && (
          <StatCell label="ETA" value={formatEta(etaSecs)} />
        )}
      </div>

      {/* Sparkline — full-width, aligned to bar */}
      {history.length >= 2 && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">Throughput</span>
            <span className="font-mono text-[11px] text-faint tabular-nums">
              {history[history.length - 1].toFixed(1)}/min
            </span>
          </div>
          <Sparkline data={history} height={28} />
        </div>
      )}
    </div>
  )
}
