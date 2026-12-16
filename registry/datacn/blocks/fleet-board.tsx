"use client"

import * as React from "react"
import {
  CheckCircleIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  RowsIcon,
  SquaresFourIcon,
  WarningIcon,
  XCircleIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import {
  FieldHealth,
  type FieldHealthItem,
} from "@/registry/datacn/ui/field-health"
import { median } from "@/registry/datacn/lib/monitoring"
import { RunStatusBadge, type RunStatus } from "@/registry/datacn/ui/run-status-badge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

// ─── Types ───────────────────────────────────────────────────────────────────

export interface FleetScraper {
  id: string
  name: string
  status: RunStatus
  /** ISO timestamp of the most recent run attempt, or null if never run. */
  lastRunAt: string | null
  /** ISO timestamp of the most recent successful run, or null if never succeeded. */
  lastSuccessAt: string | null
  /** Items collected per hour in the most recent run. */
  itemsPerHour: number
  /** Historical items-per-hour values, most-recent last. Used for sparkline and median baseline. */
  itemsPerHourHistory: number[]
  /** Per-field fill rate data for this scraper's latest run. */
  fields: FieldHealthItem[]
  /** Total item count for the latest run. */
  itemCount: number
}

export type FleetFilter = "running" | "failing" | "stale" | "degraded" | null

export interface FleetBoardProps {
  scrapers: FleetScraper[]
  /** Hours after the last successful run before a scraper is considered silently stale. Default 24. */
  staleAfterHours?: number
  onSelect?: (scraper: FleetScraper) => void
  loading?: boolean
  defaultView?: "grid" | "list"
  className?: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function relativeTime(isoString: string | null, now: Date): string {
  if (!isoString) return "Never"
  const diff = now.getTime() - new Date(isoString).getTime()
  if (diff < 0) return "Just now"
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

function isStaleFn(scraper: FleetScraper, now: Date, staleAfterHours: number): boolean {
  if (!scraper.lastSuccessAt) return true
  return now.getTime() - new Date(scraper.lastSuccessAt).getTime() > staleAfterHours * 3_600_000
}

function isFailingFn(scraper: FleetScraper): boolean {
  return scraper.status === "FAILED" || scraper.status === "TIMED_OUT"
}

function isDegradedFn(scraper: FleetScraper): boolean {
  return scraper.fields.some((f) => f.status === "degraded" || f.status === "critical")
}

function isActiveFn(scraper: FleetScraper): boolean {
  return (
    scraper.status === "RUNNING" ||
    scraper.status === "TIMING_OUT" ||
    scraper.status === "ABORTING"
  )
}

function worstFieldStatus(
  fields: FieldHealthItem[],
): "healthy" | "degraded" | "critical" {
  if (fields.some((f) => f.status === "critical")) return "critical"
  if (fields.some((f) => f.status === "degraded")) return "degraded"
  return "healthy"
}

/**
 * Sort scrapers by attention priority: failing first, then silently stale,
 * then degraded field health, then healthy. Ties are broken alphabetically by name.
 */
export function rankByAttention(
  scrapers: FleetScraper[],
  now: Date,
  staleAfterHours = 24,
): FleetScraper[] {
  return [...scrapers].sort((a, b) => {
    const rank = (s: FleetScraper): number => {
      if (isFailingFn(s)) return 0
      if (isStaleFn(s, now, staleAfterHours)) return 1
      if (isDegradedFn(s)) return 2
      return 3
    }
    const diff = rank(a) - rank(b)
    return diff !== 0 ? diff : a.name.localeCompare(b.name)
  })
}

// ─── Sparkline ───────────────────────────────────────────────────────────────

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null

  const W = 56
  const H = 14
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const rng = hi - lo || 0.001

  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * W
      const y = H - ((v - lo) / rng) * (H - 2) - 1
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")

  const last = values[values.length - 1]
  const med = median(values)
  const color =
    last < med * 0.8 ? "var(--warning)" :
    last < med * 0.95 ? "var(--warning)" :
    "var(--success)"

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      aria-hidden
      className="shrink-0 opacity-80"
    >
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// ─── Health Summary ───────────────────────────────────────────────────────────

function HealthSummary({ fields }: { fields: FieldHealthItem[] }) {
  const ws = worstFieldStatus(fields)
  const badCount = fields.filter((f) => f.status !== "healthy").length

  if (ws === "healthy") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-success">
        <CheckCircleIcon
          className="size-3.5 shrink-0"
          weight="fill"
          aria-hidden
        />
        <span>All fields healthy</span>
      </span>
    )
  }

  if (ws === "critical") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-error">
        <XCircleIcon
          className="size-3.5 shrink-0"
          weight="fill"
          aria-hidden
        />
        <span>
          {badCount} field{badCount !== 1 ? "s" : ""} critical
        </span>
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-warning">
      <WarningIcon
        className="size-3.5 shrink-0"
        weight="fill"
        aria-hidden
      />
      <span>
        {badCount} field{badCount !== 1 ? "s" : ""} degraded
      </span>
    </span>
  )
}

// ─── Summary Chip ─────────────────────────────────────────────────────────────

interface SummaryChipProps {
  label: string
  count: number
  active: boolean
  onClick: () => void
  tone?: "default" | "error" | "warning"
}

function SummaryChip({
  label,
  count,
  active,
  onClick,
  tone = "default",
}: SummaryChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-[13px]",
        "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? tone === "error"
            ? "border-error/40 bg-error/10 text-error"
            : tone === "warning"
              ? "border-warning/40 bg-warning/10 text-warning"
              : "border-foreground/20 bg-foreground/5 text-foreground"
          : "border-border bg-card text-muted-foreground hover:border-foreground/20 hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "font-mono text-[15px] font-semibold tabular-nums leading-none",
          !active && tone === "error" && "text-error",
          !active && tone === "warning" && "text-warning",
        )}
      >
        {count}
      </span>
      <span>{label}</span>
    </button>
  )
}

// ─── Scraper Card (Grid view) ─────────────────────────────────────────────────

interface ScraperCardProps {
  scraper: FleetScraper
  isStale: boolean
  now: Date
  onClick: () => void
}

function ScraperCard({ scraper, isStale, now, onClick }: ScraperCardProps) {
  const med = median(scraper.itemsPerHourHistory)
  const delta = scraper.itemsPerHour - Math.round(med)

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-[44px] flex-col gap-3 rounded-lg border bg-card p-4 text-left",
        "transition-colors hover:border-foreground/20 hover:bg-muted/30",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {/* Header: name + status */}
      <div className="flex items-start justify-between gap-2">
        <span className="line-clamp-1 text-[14px] font-medium text-foreground">
          {scraper.name}
        </span>
        <RunStatusBadge status={scraper.status} size="sm" />
      </div>

      {/* Silently stale flag */}
      {isStale && !isFailingFn(scraper) && (
        <span className="inline-flex items-center gap-1.5 self-start rounded-md bg-warning/10 px-2 py-0.5 text-[12px] text-warning">
          <ClockIcon className="size-3.5 shrink-0" aria-hidden />
          <span>Silently stale</span>
        </span>
      )}

      {/* Last good run */}
      <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
        <ClockIcon className="size-3.5 shrink-0" aria-hidden />
        <span>Last success: {relativeTime(scraper.lastSuccessAt, now)}</span>
      </div>

      {/* Items/hr + sparkline */}
      <div className="flex items-center justify-between gap-3">
        <div className="text-[12px]">
          <span className="font-mono font-semibold text-foreground tabular-nums">
            {scraper.itemsPerHour.toLocaleString()}
          </span>
          <span className="ml-1 text-muted-foreground">/hr</span>
          {delta !== 0 && (
            <span
              className={cn(
                "ml-2 font-mono text-[11px] tabular-nums",
                delta < 0 ? "text-warning" : "text-success",
              )}
            >
              {delta > 0 ? "+" : ""}
              {delta} vs avg
            </span>
          )}
        </div>
        <Sparkline values={scraper.itemsPerHourHistory} />
      </div>

      {/* Field health summary */}
      <HealthSummary fields={scraper.fields} />
    </button>
  )
}

// ─── Scraper Row (List view) ──────────────────────────────────────────────────

function ScraperRow({ scraper, isStale, now, onClick }: ScraperCardProps) {
  const med = median(scraper.itemsPerHourHistory)
  const delta = scraper.itemsPerHour - Math.round(med)

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-[44px] w-full items-center gap-3 border-b px-4 py-2.5 text-left last:border-0",
        "transition-colors hover:bg-muted/30",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
      )}
    >
      {/* Name */}
      <span className="w-[160px] min-w-0 shrink-0 truncate text-[13px] font-medium text-foreground sm:w-[200px]">
        {scraper.name}
      </span>

      {/* Status */}
      <span className="shrink-0">
        <RunStatusBadge status={scraper.status} size="sm" />
      </span>

      {/* Stale badge */}
      {isStale && !isFailingFn(scraper) ? (
        <span
          aria-label="Silently stale"
          className="hidden shrink-0 items-center gap-1 rounded bg-warning/10 px-1.5 py-0.5 text-[11px] text-warning sm:inline-flex"
        >
          <ClockIcon className="size-3" aria-hidden />
          <span>Stale</span>
        </span>
      ) : (
        <span className="hidden w-[52px] shrink-0 sm:block" aria-hidden />
      )}

      {/* Last success */}
      <span className="hidden w-[90px] shrink-0 text-[12px] text-muted-foreground sm:block">
        {relativeTime(scraper.lastSuccessAt, now)}
      </span>

      {/* Items/hr + delta + sparkline */}
      <div className="hidden shrink-0 items-center gap-2 sm:flex">
        <span className="font-mono text-[12px] tabular-nums text-foreground">
          {scraper.itemsPerHour.toLocaleString()}/hr
        </span>
        {delta !== 0 && (
          <span
            className={cn(
              "font-mono text-[11px] tabular-nums",
              delta < 0 ? "text-warning" : "text-success",
            )}
          >
            {delta > 0 ? "+" : ""}
            {delta}
          </span>
        )}
        <Sparkline values={scraper.itemsPerHourHistory} />
      </div>

      {/* Field health summary */}
      <span className="ml-auto shrink-0">
        <HealthSummary fields={scraper.fields} />
      </span>
    </button>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function FleetBoardSkeleton({ className }: { className?: string }) {
  return (
    <div
      data-slot="fleet-board-skeleton"
      className={cn("flex flex-col gap-4", className)}
    >
      {/* Summary chips */}
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-11 w-20 rounded-lg" />
        <Skeleton className="h-11 w-24 rounded-lg" />
        <Skeleton className="h-11 w-20 rounded-lg" />
        <Skeleton className="h-11 w-16 rounded-lg" />
        <Skeleton className="h-11 w-24 rounded-lg" />
      </div>
      {/* Controls row */}
      <div className="flex gap-2">
        <Skeleton className="h-8 flex-1 rounded-md" />
        <Skeleton className="h-8 w-16 rounded-md" />
      </div>
      {/* Grid cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-44 rounded-lg" />
        ))}
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function FleetBoard({
  scrapers,
  staleAfterHours = 24,
  onSelect,
  loading = false,
  defaultView = "grid",
  className,
}: FleetBoardProps) {
  const [view, setView] = React.useState<"grid" | "list">(defaultView)
  const [query, setQuery] = React.useState("")
  const [activeFilter, setActiveFilter] = React.useState<FleetFilter>(null)
  const [selectedScraper, setSelectedScraper] = React.useState<FleetScraper | null>(null)

  // Stable "now" for the current render cycle so relative times are consistent
  const now = React.useMemo(() => new Date(), [])

  if (loading) {
    return <FleetBoardSkeleton className={className} />
  }

  // Summary counts
  const counts = {
    total: scrapers.length,
    running: scrapers.filter(isActiveFn).length,
    failing: scrapers.filter(isFailingFn).length,
    stale: scrapers.filter((s) => isStaleFn(s, now, staleAfterHours)).length,
    degraded: scrapers.filter(isDegradedFn).length,
  }

  // Ranked + filtered list
  const visible = rankByAttention(scrapers, now, staleAfterHours)
    .filter((s) => {
      if (activeFilter === "running") return isActiveFn(s)
      if (activeFilter === "failing") return isFailingFn(s)
      if (activeFilter === "stale") return isStaleFn(s, now, staleAfterHours)
      if (activeFilter === "degraded") return isDegradedFn(s)
      return true
    })
    .filter(
      (s) => !query || s.name.toLowerCase().includes(query.toLowerCase()),
    )

  function handleSelect(scraper: FleetScraper) {
    setSelectedScraper(scraper)
    onSelect?.(scraper)
  }

  function toggleFilter(filter: FleetFilter) {
    setActiveFilter((f) => (f === filter ? null : filter))
  }

  return (
    <div data-slot="fleet-board" className={cn("flex flex-col gap-4", className)}>
      {/* Summary chips */}
      <div
        role="group"
        aria-label="Filter scrapers by status"
        className="flex flex-wrap gap-2"
      >
        <SummaryChip
          label="Total"
          count={counts.total}
          active={activeFilter === null}
          onClick={() => setActiveFilter(null)}
        />
        <SummaryChip
          label="Running"
          count={counts.running}
          active={activeFilter === "running"}
          onClick={() => toggleFilter("running")}
        />
        <SummaryChip
          label="Failing"
          count={counts.failing}
          active={activeFilter === "failing"}
          onClick={() => toggleFilter("failing")}
          tone="error"
        />
        <SummaryChip
          label="Stale"
          count={counts.stale}
          active={activeFilter === "stale"}
          onClick={() => toggleFilter("stale")}
          tone="warning"
        />
        <SummaryChip
          label="Degraded"
          count={counts.degraded}
          active={activeFilter === "degraded"}
          onClick={() => toggleFilter("degraded")}
          tone="warning"
        />
      </div>

      {/* Controls: search + view toggle */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <MagnifyingGlassIcon
            className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            placeholder="Search scrapers"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
            aria-label="Search scrapers"
          />
        </div>

        {/* View toggle */}
        <div
          role="group"
          aria-label="View mode"
          className="flex overflow-hidden rounded-md border"
        >
          <button
            type="button"
            onClick={() => setView("grid")}
            aria-pressed={view === "grid"}
            aria-label="Grid view"
            className={cn(
              "flex size-8 items-center justify-center transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              view === "grid"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <SquaresFourIcon className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            aria-pressed={view === "list"}
            aria-label="List view"
            className={cn(
              "flex size-8 items-center justify-center border-l transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              view === "list"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <RowsIcon className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      {/* Empty state */}
      {visible.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
          <p className="text-sm text-muted-foreground">
            {scrapers.length === 0
              ? "No scrapers yet."
              : "No scrapers match your filter."}
          </p>
        </div>
      )}

      {/* Grid view */}
      {visible.length > 0 && view === "grid" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((s) => (
            <ScraperCard
              key={s.id}
              scraper={s}
              isStale={isStaleFn(s, now, staleAfterHours)}
              now={now}
              onClick={() => handleSelect(s)}
            />
          ))}
        </div>
      )}

      {/* List view */}
      {visible.length > 0 && view === "list" && (
        <div className="overflow-hidden rounded-lg border bg-card">
          {visible.map((s) => (
            <ScraperRow
              key={s.id}
              scraper={s}
              isStale={isStaleFn(s, now, staleAfterHours)}
              now={now}
              onClick={() => handleSelect(s)}
            />
          ))}
        </div>
      )}

      {/* Detail sheet */}
      <Sheet
        open={selectedScraper !== null}
        onOpenChange={(open: boolean) => {
          if (!open) setSelectedScraper(null)
        }}
      >
        <SheetContent className="flex flex-col overflow-hidden sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{selectedScraper?.name ?? "Scraper"}</SheetTitle>
            <SheetDescription>Field health for the latest run</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            {selectedScraper !== null && (
              <FieldHealth
                fields={selectedScraper.fields}
                itemCount={{
                  current: selectedScraper.itemCount,
                  baseline: selectedScraper.itemCount,
                }}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
