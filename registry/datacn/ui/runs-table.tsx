"use client"

import * as React from "react"
import { CaretRightIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { DatasetTable, type ColumnDef } from "@/registry/datacn/ui/dataset-table"
import { RunStatusBadge, type RunStatus } from "@/registry/datacn/ui/run-status-badge"
import { Skeleton } from "@/components/ui/skeleton"

export type { RunStatus }

// ---- Types -----------------------------------------------------------------

export interface Run {
  id: string
  actorName: string
  status: RunStatus
  startedAt: string | null
  finishedAt: string | null
  durationMs: number | null
  itemCount: number
  costUsd: number
}

export interface RunsTableProps {
  runs: Run[]
  onRowClick?: (run: Run) => void
  /** Show a loading skeleton instead of content. Default false. */
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function RunsTableSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="runs-table-skeleton"
      className={cn("overflow-hidden rounded-lg border bg-card", className)}
    >
      <span className="sr-only">Loading runs table...</span>
      {/* Toolbar */}
      <div className="flex h-10 items-center gap-2 border-b px-3">
        <Skeleton className="h-7 w-48 rounded-md" />
        <Skeleton className="ml-auto size-7 rounded-md" />
      </div>
      {/* Header */}
      <div className="flex items-center gap-4 border-b bg-muted/30 px-3 py-2">
        {[110, 160, 110, 90, 80, 80].map((w, i) => (
          <Skeleton key={i} className="h-3 rounded-sm" style={{ width: w }} />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b px-3 py-2.5 last:border-0">
          <Skeleton className="h-5 w-[90px] rounded-full" />
          <Skeleton className="h-3 w-40 rounded-sm" />
          <Skeleton className="h-3 w-20 rounded-sm" />
          <Skeleton className="ml-auto h-3 w-16 rounded-sm" />
          <Skeleton className="h-3 w-14 rounded-sm" />
          <Skeleton className="h-3 w-14 rounded-sm" />
        </div>
      ))}
    </div>
  )
}

// ---- Formatting helpers ----------------------------------------------------

const UTC_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

function formatAbsoluteTime(iso: string): string {
  return UTC_FMT.format(new Date(iso)) + " UTC"
}

function formatDuration(ms: number | null): string {
  if (ms === null) return "-"
  if (ms < 1000) return `${ms}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`
  const m = Math.floor(ms / 60_000)
  const s = Math.round((ms % 60_000) / 1000)
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

const NOW_TICK_MS = 60_000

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

function RelativeTime({ iso }: { iso: string | null }) {
  const now = useNow()

  if (!iso) return <span className="text-muted-foreground">-</span>

  const title = formatAbsoluteTime(iso)
  const diffMs = now === null ? -1 : now - new Date(iso).getTime()

  if (now === null || diffMs < 0) {
    return (
      <time dateTime={iso} title={title} className="font-mono text-[12px] text-muted-foreground">
        {title}
      </time>
    )
  }

  let rel: string
  if (diffMs < 60_000) rel = "just now"
  else if (diffMs < 3_600_000) rel = `${Math.round(diffMs / 60_000)}m ago`
  else if (diffMs < 86_400_000) rel = `${Math.round(diffMs / 3_600_000)}h ago`
  else rel = `${Math.round(diffMs / 86_400_000)}d ago`

  return (
    <time dateTime={iso} title={title} className="font-mono text-[12px] tabular-nums text-muted-foreground">
      {rel}
    </time>
  )
}

// ---- Columns ---------------------------------------------------------------

function ChevronCell() {
  return (
    <span className="flex items-center justify-center opacity-0 transition-opacity duration-100 group-hover/row:opacity-100">
      <CaretRightIcon className="size-3.5 text-muted-foreground" />
    </span>
  )
}

const RUNS_COLUMNS: ColumnDef[] = [
  {
    key: "status",
    label: "Status",
    render: (v) => <RunStatusBadge status={v as RunStatus} size="sm" />,
    width: 110,
  },
  {
    key: "actorName",
    label: "Actor / Job",
    render: (v) => (
      <span className="font-mono text-[12px]">{String(v)}</span>
    ),
  },
  {
    key: "startedAt",
    label: "Started",
    render: (v) => <RelativeTime iso={v as string | null} />,
    width: 110,
  },
  {
    key: "durationMs",
    label: "Duration",
    align: "right",
    render: (v) => (
      <span className="block font-mono text-[12px] tabular-nums text-right">
        {formatDuration(v as number | null)}
      </span>
    ),
    width: 90,
  },
  {
    key: "itemCount",
    label: "Items",
    align: "right",
    render: (v) => (
      <span className="block font-mono text-[12px] tabular-nums text-right">
        {(v as number).toLocaleString()}
      </span>
    ),
    width: 80,
  },
  {
    key: "costUsd",
    label: "Cost",
    align: "right",
    render: (v) => (
      <span className="block font-mono text-[12px] tabular-nums text-right">
        {new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: 2,
        }).format(v as number)}
      </span>
    ),
    width: 80,
  },
  {
    key: "_chevron",
    label: "",
    sortable: false,
    filterable: false,
    render: () => <ChevronCell />,
    width: 32,
  },
]

// ---- Component -------------------------------------------------------------

export function RunsTable({ runs, onRowClick, loading = false, className }: RunsTableProps) {
  if (loading) {
    return <RunsTableSkeleton className={className} />
  }

  // Filter out the chevron column data from each run when exporting
  const rows = runs as unknown as Record<string, unknown>[]

  return (
    <DatasetTable
      data={rows}
      columns={RUNS_COLUMNS}
      sortable
      filterable={false}
      pagination={{ pageSize: 25 }}
      exportable
      exportFilename="runs"
      onRowClick={
        onRowClick
          ? (row, _i) => onRowClick(row as unknown as Run)
          : undefined
      }
      className={className}
      emptyMessage="No runs yet"
    />
  )
}
