"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import {
  CheckCircle,
  Warning,
  XCircle,
  ChartBar,
  ListDashes,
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
import { countDelta } from "@/registry/datacn/lib/monitoring"

// ─── Types ───────────────────────────────────────────────────────────────────

export interface FieldHealthItem {
  /** Name of the extracted field. */
  field: string
  /** Current fill rate for this run, 0–1. */
  currentRate: number
  /** Trailing-median baseline fill rate across recent runs, 0–1. */
  baselineRate: number
  /** Pre-computed health status. */
  status: "healthy" | "degraded" | "critical"
}

export interface FieldHealthProps {
  /** Per-field fill rate data, one entry per extracted field. */
  fields: FieldHealthItem[]
  /** Item count for the current run vs. the trailing-median baseline. */
  itemCount: { current: number; baseline: number }
  /**
   * Minimum drop in fill rate before a field is flagged degraded.
   * Expressed as a fraction (0–1). Default 0.1 (10 pp).
   */
  degradedThreshold?: number
  /**
   * Drop fraction at which a field becomes critical. Default 0.3 (30 pp).
   */
  criticalThreshold?: number
  /**
   * Historical fill rates per field, most-recent last.
   * Rendered as an inline sparkline when at least 2 values are present.
   */
  history?: Record<string, number[]>
  loading?: boolean
  className?: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function toPct(rate: number): number {
  return Math.round(rate * 100)
}

type Tone = "success" | "warning" | "error"

type FieldStatus = FieldHealthItem["status"]

const statusTone: Record<FieldStatus, Tone> = {
  healthy:  "success",
  degraded: "warning",
  critical: "error",
}

const toneBar: Record<Tone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  error:   "bg-error",
}

const toneText: Record<Tone, string> = {
  success: "text-success",
  warning: "text-warning",
  error:   "text-error",
}

type PhosphorIcon = React.ComponentType<{
  className?: string
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone"
  "aria-hidden"?: boolean
}>

const statusIcon: Record<FieldStatus, PhosphorIcon> = {
  healthy:  CheckCircle as PhosphorIcon,
  degraded: Warning    as PhosphorIcon,
  critical: XCircle    as PhosphorIcon,
}

const statusLabel: Record<FieldStatus, string> = {
  healthy:  "Healthy",
  degraded: "Degraded",
  critical: "Critical",
}

// ─── Sparkline ───────────────────────────────────────────────────────────────

function Sparkline({ values, status }: { values: number[]; status: FieldStatus }) {
  if (values.length < 2) return null

  const W = 56
  const H = 14
  const lo  = Math.min(...values)
  const hi  = Math.max(...values)
  const rng = hi - lo || 0.001

  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * W
      const y = H - ((v - lo) / rng) * (H - 2) - 1
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")

  const stroke =
    status === "critical" ? "var(--error)" :
    status === "degraded" ? "var(--warning)" :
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
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// ─── Trend history table (accessible alternative for sparklines) ──────────────

function TrendTable({
  fields,
  history,
}: {
  fields: FieldHealthItem[]
  history: Record<string, number[]>
}) {
  const withHistory = fields.filter((f) => (history[f.field]?.length ?? 0) >= 2)
  if (withHistory.length === 0) return null

  const maxLen = Math.max(...withHistory.map((f) => history[f.field].length))
  const colLabels = Array.from({ length: maxLen }, (_, i) =>
    i === maxLen - 1 ? "Current" : `Run −${maxLen - 1 - i}`,
  )

  return (
    <details className="mt-1">
      <summary className="w-fit cursor-pointer select-none text-[11px] text-muted-foreground hover:text-foreground">
        Show trend history
      </summary>
      <div className="mt-2 overflow-x-auto rounded-md border">
        <table className="w-full text-[12px] font-mono tabular-nums">
          <thead>
            <tr className="border-b bg-muted/40">
              <th scope="col" className="px-2 py-1.5 text-left font-medium text-muted-foreground">
                Field
              </th>
              {colLabels.map((l, i) => (
                <th key={i} scope="col" className="px-2 py-1.5 text-right font-medium text-muted-foreground">
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {withHistory.map((f) => {
              const vals = history[f.field]
              return (
                <tr key={f.field} className="border-b last:border-0">
                  <td className="px-2 py-1.5 text-left">{f.field}</td>
                  {vals.map((v, i) => (
                    <td key={i} className="px-2 py-1.5 text-right">
                      {toPct(v)}%
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </details>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function FieldHealthSkeleton({ className }: { className?: string }) {
  return (
    <div
      data-slot="field-health-skeleton"
      className={cn("flex flex-col gap-3", className)}
    >
      {/* Item count row */}
      <Skeleton className="h-9 w-full rounded-md" />
      {/* Sub-header row */}
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-9 w-24 rounded-md" />
      </div>
      {/* Table rows */}
      <div className="rounded-md border">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 border-b px-3 py-2.5 last:border-0"
          >
            <Skeleton className="h-3.5 w-20 shrink-0" />
            <Skeleton className="h-3.5 w-16 shrink-0" />
            <Skeleton className="h-2 flex-1 rounded-full" />
            <Skeleton className="h-5 w-10 shrink-0 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function FieldHealth({
  fields,
  itemCount,
  degradedThreshold = 0.1,
  criticalThreshold  = 0.3,
  history,
  loading = false,
  className,
}: FieldHealthProps) {
  const [tableView, setTableView] = React.useState(false)

  if (loading) {
    return <FieldHealthSkeleton className={className} />
  }

  if (fields.length === 0) {
    return (
      <div
        data-slot="field-health"
        className={cn(
          "flex flex-col items-center justify-center gap-2 py-10 text-center",
          className,
        )}
      >
        <p className="text-sm text-muted-foreground">
          No field data available for this run.
        </p>
      </div>
    )
  }

  // Item count section
  const count = countDelta(itemCount.current, itemCount.baseline)
  const countDropFraction = count.delta < 0 ? Math.abs(count.deltaPercent) : 0
  const countTone: Tone =
    countDropFraction >= criticalThreshold ? "error"   :
    countDropFraction >= degradedThreshold ? "warning" :
    "success"
  const countStatus: FieldStatus =
    countTone === "error" ? "critical" : countTone === "warning" ? "degraded" : "healthy"
  const CountIcon = statusIcon[countStatus]

  // Summary counts
  const degradedCount = fields.filter((f) => f.status === "degraded").length
  const criticalCount = fields.filter((f) => f.status === "critical").length

  const hasHistory = !!(history && Object.keys(history).length > 0)
  const showSparklines = hasHistory && !tableView

  return (
    <div
      data-slot="field-health"
      className={cn("flex flex-col gap-3", className)}
    >
      {/* Item count summary row */}
      <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
        <div className="flex items-center gap-2">
          <CountIcon
            className={cn("size-4 shrink-0", toneText[countTone])}
            weight="fill"
            aria-hidden
          />
          <span className="text-sm font-medium">Item count</span>
        </div>
        <div className="flex items-center gap-2 text-sm tabular-nums">
          <span className={cn("font-mono font-semibold", toneText[countTone])}>
            {count.current.toLocaleString()}
          </span>
          <span className="text-muted-foreground">
            of {count.baseline.toLocaleString()} expected
          </span>
          {count.delta !== 0 && (
            <Badge
              variant={
                countTone === "error"   ? "destructive" :
                countTone === "warning" ? "outline" :
                "secondary"
              }
            >
              <span className="font-mono tabular-nums">
                {count.delta > 0 ? "+" : ""}
                {Math.round(count.deltaPercent * 100)}%
              </span>
            </Badge>
          )}
        </div>
      </div>

      {/* Sub-header: summary + view toggle */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {fields.length} fields
          {criticalCount > 0 && (
            <span className={cn("ml-2", toneText["error"])}>
              {criticalCount} critical
            </span>
          )}
          {degradedCount > 0 && (
            <span className={cn("ml-2", toneText["warning"])}>
              {degradedCount} degraded
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => setTableView((v) => !v)}
          className={cn(
            "flex min-h-[44px] items-center gap-1.5 rounded-md px-2 py-1 text-[12px]",
            "text-muted-foreground hover:bg-muted hover:text-foreground",
            "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
          aria-pressed={tableView}
          aria-label={tableView ? "Switch to bar view" : "Switch to table view"}
        >
          {tableView ? (
            <>
              <ChartBar className="size-3.5 shrink-0" aria-hidden />
              <span>Bar view</span>
            </>
          ) : (
            <>
              <ListDashes className="size-3.5 shrink-0" aria-hidden />
              <span>Table view</span>
            </>
          )}
        </button>
      </div>

      {/* Main table */}
      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col" className="w-[160px]">
                Field
              </TableHead>
              <TableHead scope="col" className="w-[100px]">
                Status
              </TableHead>
              <TableHead scope="col">
                {tableView ? "Current / Baseline" : "Fill rate"}
              </TableHead>
              <TableHead scope="col" className="w-[64px] text-right">
                Change
              </TableHead>
              {showSparklines && (
                <TableHead scope="col" className="w-[72px]">
                  Trend
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.map((item) => {
              const tone     = statusTone[item.status]
              const Icon     = statusIcon[item.status]
              const curPct   = toPct(item.currentRate)
              const basePct  = toPct(item.baselineRate)
              const deltaPP  = curPct - basePct

              return (
                <TableRow key={item.field}>
                  {/* Field name */}
                  <TableCell>
                    <span className="font-mono text-[13px]">{item.field}</span>
                  </TableCell>

                  {/* Status: icon + label — never color alone */}
                  <TableCell>
                    <span
                      className={cn(
                        "flex items-center gap-1.5 text-[12px]",
                        toneText[tone],
                      )}
                    >
                      <Icon
                        className="size-3.5 shrink-0"
                        weight="fill"
                        aria-hidden
                      />
                      <span>{statusLabel[item.status]}</span>
                    </span>
                  </TableCell>

                  {/* Rate / bar */}
                  <TableCell>
                    {tableView ? (
                      <span className="font-mono text-[13px] tabular-nums">
                        {curPct}%{" "}
                        <span className="text-[12px] text-muted-foreground">
                          (baseline {basePct}%)
                        </span>
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div
                          role="meter"
                          aria-label={`${item.field}: ${curPct}% filled, baseline ${basePct}%`}
                          aria-valuenow={curPct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuetext={`${curPct}% filled (baseline ${basePct}%)`}
                          className="relative h-2 flex-1 overflow-hidden rounded-full bg-muted"
                        >
                          <div
                            className={cn(
                              "h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300",
                              toneBar[tone],
                            )}
                            style={{ width: `${curPct}%` }}
                          />
                          {/* Baseline tick */}
                          <span
                            aria-hidden
                            className="pointer-events-none absolute bottom-0 top-0 w-px opacity-60"
                            style={{
                              left: `${basePct}%`,
                              backgroundColor: "var(--muted-foreground)",
                            }}
                          />
                        </div>
                        <span className="w-9 shrink-0 text-right font-mono text-[12px] tabular-nums">
                          {curPct}%
                        </span>
                      </div>
                    )}
                  </TableCell>

                  {/* Delta badge */}
                  <TableCell className="text-right">
                    <Badge
                      variant={
                        item.status === "critical" ? "destructive" :
                        item.status === "degraded"  ? "outline" :
                        "secondary"
                      }
                    >
                      <span className="font-mono tabular-nums">
                        {deltaPP >= 0 ? "+" : ""}
                        {deltaPP}pp
                      </span>
                    </Badge>
                  </TableCell>

                  {/* Sparkline */}
                  {showSparklines && (
                    <TableCell>
                      {history?.[item.field] && history[item.field].length >= 2 ? (
                        <Sparkline
                          values={history[item.field]}
                          status={item.status}
                        />
                      ) : (
                        <span
                          className="text-[11px] text-muted-foreground"
                          aria-hidden
                        >
                          —
                        </span>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* Trend history table: accessible alternative for sparklines */}
      {hasHistory && (
        <TrendTable fields={fields} history={history!} />
      )}
    </div>
  )
}
