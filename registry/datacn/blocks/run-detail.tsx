"use client"

import * as React from "react"
import { ClockIcon, CurrencyDollarIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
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
  className?: string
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
  className,
}: RunDetailProps) {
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
