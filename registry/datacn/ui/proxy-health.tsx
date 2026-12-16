"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import {
  ArrowsClockwise,
  Warning,
  WifiSlash,
  CaretDown,
  CaretRight,
  Trash,
} from "@phosphor-icons/react"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { CreditMeter } from "@/registry/datacn/ui/credit-meter"

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ProxySummary {
  /** Total proxy count in the pool. */
  total: number
  /** Proxies currently responding as alive. */
  alive: number
  /** Proxies confirmed unreachable. */
  dead: number
  /** Proxies in a cool-down period after a ban or rate-limit. */
  coolingDown: number
  /** Overall pool success rate, 0–1. */
  successRate: number
}

export interface ProxyGroup {
  /** Group name, e.g. "us-east" or "datacenter-eu". */
  name: string
  /** Alive proxy count in this group. */
  alive: number
  /** Total proxy count in this group. */
  total: number
  /** Request success rate for this group, 0–1. */
  successRate: number
  /** Median response latency in milliseconds. */
  medianLatencyMs: number
  /** Rate of blocked requests, 0–1. */
  blockRate: number
  /** Rate of captcha-triggered requests, 0–1. */
  captchaRate: number
  /** Bandwidth consumed by this group in GB. */
  bandwidthGb: number
}

export interface DeadProxy {
  id: string
  lastError: string
  lastSeen: Date | string
}

export interface BandwidthUsage {
  usedGb: number
  budgetGb: number
}

export interface ProxyHealthProps {
  summary: ProxySummary
  groups: ProxyGroup[]
  /** Bandwidth consumed vs budget. When provided, renders a CreditMeter. */
  bandwidth?: BandwidthUsage
  /** Proxies confirmed dead, shown in a collapsible list. */
  deadProxies?: DeadProxy[]
  /**
   * Success rate below which a group row is flagged with a warning icon + label.
   * Default 0.9.
   */
  successWarnBelow?: number
  /** Called with the IDs of proxies selected for retirement. */
  onRetire?: (proxyIds: string[]) => void
  /** Called when the user requests a pool refresh. */
  onRefresh?: () => void
  loading?: boolean
  className?: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function toPct(rate: number): string {
  return `${Math.round(rate * 100)}%`
}

function formatMs(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`
  return `${Math.round(ms)}ms`
}

function formatGb(gb: number): string {
  if (gb < 1) return `${(gb * 1024).toFixed(0)} MB`
  return `${gb.toFixed(1)} GB`
}

function formatRelTime(dt: Date | string): string {
  const d = dt instanceof Date ? dt : new Date(dt)
  const diff = Date.now() - d.getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

// ─── Pool summary stat cell ───────────────────────────────────────────────────

function PoolStat({
  label,
  value,
  tone,
}: {
  label: string
  value: React.ReactNode
  tone?: "success" | "warning" | "error" | "neutral"
}) {
  const toneText =
    tone === "success" ? "text-success" :
    tone === "warning" ? "text-warning" :
    tone === "error"   ? "text-error"   :
    "text-foreground"

  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span
        className={cn(
          "font-mono text-[22px] font-semibold tabular-nums leading-none",
          toneText,
        )}
      >
        {value}
      </span>
    </div>
  )
}

// ─── Inline CSS success rate bar ──────────────────────────────────────────────

function SuccessBar({
  rate,
  warnBelow,
  label,
}: {
  rate: number
  warnBelow: number
  label: string
}) {
  const pct = Math.round(rate * 100)
  const barClass = rate < warnBelow ? "bg-warning" : "bg-success"

  return (
    <div className="flex items-center gap-2">
      <div
        role="meter"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${pct}% success rate`}
        className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300",
            barClass,
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-10 shrink-0 text-right font-mono text-[12px] tabular-nums">
        {pct}%
      </span>
    </div>
  )
}

// ─── Dead proxy collapsible list ──────────────────────────────────────────────

const DEAD_PAGE_SIZE = 5

function DeadProxyList({
  proxies,
  onRetire,
}: {
  proxies: DeadProxy[]
  onRetire?: (ids: string[]) => void
}) {
  const [expanded, setExpanded] = React.useState(false)
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [showing, setShowing] = React.useState(DEAD_PAGE_SIZE)

  const visible = proxies.slice(0, showing)
  const remaining = proxies.length - showing

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function handleRetire() {
    if (!onRetire) return
    onRetire(Array.from(selected))
    setSelected(new Set())
  }

  return (
    <div className="rounded-md border">
      {/* Collapsible trigger */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className={cn(
          "flex w-full items-center justify-between gap-2 px-3 py-2.5",
          "text-[13px] font-medium text-foreground transition-colors hover:bg-muted",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
          expanded && "border-b",
        )}
        aria-expanded={expanded}
        aria-controls="dead-proxy-panel"
      >
        <span className="flex items-center gap-1.5">
          <WifiSlash
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden
            weight="bold"
          />
          Dead proxies
          <Badge variant="secondary" className="ml-1">
            {proxies.length}
          </Badge>
        </span>
        {expanded ? (
          <CaretDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        ) : (
          <CaretRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        )}
      </button>

      {expanded && (
        <div id="dead-proxy-panel">
          {/* Selection action bar */}
          {onRetire && selected.size > 0 && (
            <div className="flex items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2">
              <span className="text-[12px] text-muted-foreground">
                {selected.size} selected
              </span>
              <button
                type="button"
                onClick={handleRetire}
                className={cn(
                  "flex items-center gap-1.5 rounded px-2 py-1 text-[12px] font-medium text-error",
                  "transition-colors hover:bg-error/10",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <Trash className="size-3.5 shrink-0" aria-hidden weight="bold" />
                Retire selected
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {onRetire && (
                    <TableHead scope="col" className="w-8">
                      <span className="sr-only">Select</span>
                    </TableHead>
                  )}
                  <TableHead scope="col">Proxy ID</TableHead>
                  <TableHead scope="col">Last error</TableHead>
                  <TableHead scope="col" className="w-28 text-right">
                    Last seen
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((p) => (
                  <TableRow key={p.id}>
                    {onRetire && (
                      <TableCell>
                        <input
                          type="checkbox"
                          aria-label={`Select proxy ${p.id} for retirement`}
                          checked={selected.has(p.id)}
                          onChange={() => toggleSelect(p.id)}
                          className="size-4 cursor-pointer rounded border-border accent-brand"
                        />
                      </TableCell>
                    )}
                    <TableCell>
                      <span className="font-mono text-[12px]">{p.id}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-[12px] text-muted-foreground">
                        {p.lastError}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="text-[12px] tabular-nums text-muted-foreground">
                        {formatRelTime(p.lastSeen)}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {remaining > 0 && (
            <div className="border-t px-3 py-2">
              <button
                type="button"
                onClick={() => setShowing((n) => n + DEAD_PAGE_SIZE)}
                className={cn(
                  "text-[12px] text-muted-foreground transition-colors hover:text-foreground",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                Show {Math.min(remaining, DEAD_PAGE_SIZE)} more ({remaining} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function ProxyHealthSkeleton({ className }: { className?: string }) {
  return (
    <div
      data-slot="proxy-health-skeleton"
      className={cn("flex flex-col gap-4", className)}
    >
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-7 w-12" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-1.5 w-full" />
      </div>
      <Skeleton className="h-48 w-full rounded-md" />
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ProxyHealth({
  summary,
  groups,
  bandwidth,
  deadProxies,
  successWarnBelow = 0.9,
  onRetire,
  onRefresh,
  loading = false,
  className,
}: ProxyHealthProps) {
  if (loading) {
    return <ProxyHealthSkeleton className={className} />
  }

  if (summary.total === 0) {
    return (
      <div
        data-slot="proxy-health"
        className={cn(
          "rounded-md border border-dashed py-10 text-center text-[13px] text-muted-foreground",
          className,
        )}
      >
        No proxies reported yet
      </div>
    )
  }

  const poolWarn = summary.successRate < successWarnBelow

  return (
    <div data-slot="proxy-health" className={cn("flex flex-col gap-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-semibold text-foreground">Proxy pool</h2>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className={cn(
              "flex min-h-[32px] items-center gap-1.5 rounded-md border px-3 py-1.5",
              "text-[12px] font-medium text-muted-foreground transition-colors",
              "hover:bg-muted hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <ArrowsClockwise className="size-3.5 shrink-0" aria-hidden weight="bold" />
            Refresh
          </button>
        )}
      </div>

      {/* Pool summary stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <PoolStat label="Total" value={summary.total} />
        <PoolStat
          label="Alive"
          value={summary.alive}
          tone={summary.alive > 0 ? "success" : "error"}
        />
        <PoolStat
          label="Dead"
          value={summary.dead}
          tone={summary.dead > 0 ? "error" : "neutral"}
        />
        <PoolStat
          label="Cooling down"
          value={summary.coolingDown}
          tone={summary.coolingDown > 0 ? "warning" : "neutral"}
        />
      </div>

      {/* Overall success rate */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] text-muted-foreground">
            Overall success rate
          </span>
          {poolWarn && (
            <span className="flex items-center gap-1 text-[12px] font-medium text-warning">
              <Warning className="size-3.5 shrink-0" aria-hidden weight="fill" />
              Below target
            </span>
          )}
        </div>
        <SuccessBar
          rate={summary.successRate}
          warnBelow={successWarnBelow}
          label="Overall pool success rate"
        />
      </div>

      {/* Groups breakdown table */}
      <div className="overflow-hidden rounded-md border">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Group</TableHead>
                <TableHead scope="col" className="w-24">
                  Alive / Total
                </TableHead>
                <TableHead scope="col" className="w-40">
                  Success rate
                </TableHead>
                <TableHead scope="col" className="w-24">
                  Latency
                </TableHead>
                <TableHead scope="col" className="w-20">
                  Block rate
                </TableHead>
                <TableHead scope="col" className="w-20">
                  Captcha
                </TableHead>
                <TableHead scope="col" className="w-24">
                  Bandwidth
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.map((g) => {
                const warn = g.successRate < successWarnBelow
                const latencyWarn = g.medianLatencyMs > 3000

                return (
                  <TableRow key={g.name}>
                    {/* Group name + inline warning label */}
                    <TableCell>
                      <span className="flex items-center gap-1.5">
                        <span className="font-mono text-[13px]">{g.name}</span>
                        {warn && (
                          <span className="flex items-center gap-1 text-[11px] font-medium text-warning">
                            <Warning
                              className="size-3 shrink-0"
                              aria-hidden
                              weight="fill"
                            />
                            Weak
                          </span>
                        )}
                      </span>
                    </TableCell>

                    {/* Alive / total */}
                    <TableCell>
                      <span className="font-mono text-[13px] tabular-nums">
                        <span
                          className={
                            g.alive < g.total ? "text-warning" : "text-success"
                          }
                        >
                          {g.alive}
                        </span>
                        <span className="text-muted-foreground">/{g.total}</span>
                      </span>
                    </TableCell>

                    {/* Success rate bar */}
                    <TableCell>
                      <SuccessBar
                        rate={g.successRate}
                        warnBelow={successWarnBelow}
                        label={`${g.name} success rate`}
                      />
                    </TableCell>

                    {/* Median latency */}
                    <TableCell>
                      <span
                        className={cn(
                          "font-mono text-[13px] tabular-nums",
                          latencyWarn ? "text-warning" : "text-foreground",
                        )}
                      >
                        {formatMs(g.medianLatencyMs)}
                      </span>
                    </TableCell>

                    {/* Block rate */}
                    <TableCell>
                      <span
                        className={cn(
                          "font-mono text-[13px] tabular-nums",
                          g.blockRate > 0.1
                            ? "text-error"
                            : g.blockRate > 0.05
                              ? "text-warning"
                              : "text-foreground",
                        )}
                      >
                        {toPct(g.blockRate)}
                      </span>
                    </TableCell>

                    {/* Captcha rate */}
                    <TableCell>
                      <span
                        className={cn(
                          "font-mono text-[13px] tabular-nums",
                          g.captchaRate > 0.05 ? "text-warning" : "text-foreground",
                        )}
                      >
                        {toPct(g.captchaRate)}
                      </span>
                    </TableCell>

                    {/* Bandwidth */}
                    <TableCell>
                      <span className="font-mono text-[13px] tabular-nums text-foreground">
                        {formatGb(g.bandwidthGb)}
                      </span>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Bandwidth budget via CreditMeter */}
      {bandwidth && (
        <CreditMeter
          label="Bandwidth budget"
          used={bandwidth.usedGb}
          total={bandwidth.budgetGb}
          unit="GB"
          format={(v) => `${v.toFixed(1)} GB`}
        />
      )}

      {/* Dead proxy collapsible list */}
      {deadProxies && deadProxies.length > 0 && (
        <DeadProxyList proxies={deadProxies} onRetire={onRetire} />
      )}
    </div>
  )
}
