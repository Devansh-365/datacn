"use client"

import * as React from "react"
import { ClockIcon, CurrencyDollarIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RunStatusBadge, type RunStatus } from "@/registry/datacn/ui/run-status-badge"
import { Timeline, type TimelineEvent } from "@/registry/datacn/ui/timeline"
import { LogViewer, type LogLine } from "@/registry/datacn/ui/log-viewer"
import { JsonViewer } from "@/registry/datacn/ui/json-viewer"

export interface RunDetailProps {
  /** The run identifier shown in the header. */
  runId: string
  /** Actor name or path shown above the run id. */
  actorName?: string
  /** Current run status. */
  status: RunStatus
  /** Total run duration in milliseconds, or null if still running. */
  durationMs: number | null
  /** Total cost in USD, or null if not yet billed. */
  costUsd: number | null
  /** Timeline events in chronological order. */
  events: TimelineEvent[]
  /** Log lines to display in the Logs tab. */
  logs: LogLine[]
  /** Output JSON shown in the Output tab. */
  output: unknown
  /** Show a loading skeleton instead of content. Default false. */
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function RunDetailSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="run-detail-skeleton"
      className={cn("flex flex-col gap-4", className)}
    >
      <span className="sr-only">Loading run detail...</span>
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3">
        <div className="flex flex-1 flex-col gap-1">
          <Skeleton className="h-3 w-32 rounded-sm" />
          <Skeleton className="h-4 w-48 rounded-sm" />
        </div>
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-4 w-16 rounded-sm" />
        <Skeleton className="h-4 w-14 rounded-sm" />
      </div>
      {/* Body */}
      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        {/* Timeline skeleton */}
        <div className="rounded-lg border bg-card p-4">
          <Skeleton className="mb-2 h-3 w-16 rounded-sm" />
          <div className="flex flex-col gap-5">
            {[90, 110, 80, 130, 70].map((w, i) => (
              <div key={i} className="flex gap-3">
                <div className="flex flex-col items-center gap-1">
                  <Skeleton className="size-2.5 rounded-full" />
                  {i < 4 && <Skeleton className="h-8 w-px rounded-none opacity-40" />}
                </div>
                <div className="flex flex-1 flex-col gap-1 pb-1">
                  <Skeleton className="h-3.5 rounded-sm" style={{ width: w }} />
                  <Skeleton className="h-3 w-16 rounded-sm opacity-60" />
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* Tabs skeleton */}
        <div className="flex flex-col gap-3">
          <div className="flex gap-3 border-b pb-0">
            <Skeleton className="h-6 w-12 rounded-sm" />
            <Skeleton className="h-6 w-16 rounded-sm" />
          </div>
          <div className="flex flex-col gap-1 overflow-hidden rounded-lg border bg-card p-2" style={{ minHeight: 200 }}>
            {[180, 240, 160, 200, 140, 220, 190, 170, 210, 155].map((w, i) => (
              <div key={i} className="flex h-[22px] items-center gap-2 px-1">
                <Skeleton className="h-3 w-6 shrink-0 rounded-sm opacity-40" />
                <Skeleton className="h-3 w-8 shrink-0 rounded-sm" />
                <Skeleton className="h-3 rounded-sm" style={{ width: w }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`
  const m = Math.floor(ms / 60_000)
  const s = Math.round((ms % 60_000) / 1000)
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

export function RunDetail({
  runId,
  actorName,
  status,
  durationMs,
  costUsd,
  events,
  logs,
  output,
  loading = false,
  className,
}: RunDetailProps) {
  if (loading) {
    return <RunDetailSkeleton className={className} />
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {/* Header */}
      <header className="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3">
        <div className="min-w-0 flex-1">
          {actorName && (
            <p className="mb-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {actorName}
            </p>
          )}
          <p className="font-mono text-[13px] leading-none text-foreground">{runId}</p>
        </div>
        <RunStatusBadge status={status} />
        {durationMs !== null && (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <ClockIcon className="size-3.5" aria-hidden />
            <span>{formatDuration(durationMs)}</span>
          </span>
        )}
        {costUsd !== null && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[13px] text-muted-foreground">
            <CurrencyDollarIcon className="size-3.5" aria-hidden />
            <span>{costUsd.toFixed(4)}</span>
          </span>
        )}
      </header>

      {/* Body */}
      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        {/* Left: Timeline */}
        <section aria-label="Run timeline">
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Timeline
          </h2>
          <div className="rounded-lg border bg-card">
            <Timeline events={events} maxHeight={500} />
          </div>
        </section>

        {/* Right: Logs + Output */}
        <section aria-label="Run output">
          <Tabs defaultValue="logs" className="gap-0">
            <TabsList variant="line" className="mb-3">
              <TabsTrigger value="logs">Logs</TabsTrigger>
              <TabsTrigger value="output">Output</TabsTrigger>
            </TabsList>
            <TabsContent value="logs">
              <div
                className="overflow-auto rounded-lg border bg-card"
                style={{ maxHeight: 500 }}
              >
                <LogViewer lines={logs} />
              </div>
            </TabsContent>
            <TabsContent value="output">
              <div className="rounded-lg border bg-card">
                <JsonViewer data={output} maxHeight={500} defaultExpanded={2} />
              </div>
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </div>
  )
}
