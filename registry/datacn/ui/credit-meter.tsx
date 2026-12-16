"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

export interface CreditMeterProps {
  /** Amount used. */
  used: number
  /** Total available. */
  total: number
  /** Display label above the bar. */
  label?: string
  /**
   * How to format used/total values.
   * "currency" prefixes with $. "units" appends the unit string.
   * Pass a custom function for full control.
   */
  format?: "currency" | "units" | ((value: number) => string)
  /** Unit label shown after the value when format="units". Default "credits". */
  unit?: string
  /** Usage fraction (0-1) at which the bar turns warning. Default 0.7. */
  warningThreshold?: number
  /** Usage fraction (0-1) at which the bar turns error. Default 0.9. */
  errorThreshold?: number
  /** Optional text shown below the bar, e.g. "Resets on Jan 1". */
  resetsOn?: string
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function CreditMeterSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="credit-meter-skeleton"
      className={cn("flex flex-col gap-2", className)}
    >
      <span className="sr-only">Loading ...</span>
      <div className="flex items-start justify-between gap-2">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3.5 w-28" />
      </div>
      <Skeleton className="h-1.5 w-full rounded-full" />
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-3 w-12" />
      </div>
    </div>
  )
}

function formatValue(value: number, format: CreditMeterProps["format"], unit: string): string {
  if (!format || format === "units") {
    return `${value.toLocaleString()} ${unit}`
  }
  if (format === "currency") {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(value)
  }
  return format(value)
}

type Tone = "success" | "warning" | "error"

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

export function CreditMeter({
  used,
  total,
  label,
  format = "units",
  unit = "credits",
  warningThreshold = 0.7,
  errorThreshold = 0.9,
  resetsOn,
  loading = false,
  className,
}: CreditMeterProps) {
  if (loading) return <CreditMeterSkeleton className={className} />

  const fraction = total > 0 ? Math.min(used / total, 1) : 0
  const pct = Math.round(fraction * 100)

  const tone: Tone =
    fraction >= errorThreshold ? "error" :
    fraction >= warningThreshold ? "warning" :
    "success"

  const usedFormatted  = formatValue(used,  format, unit)
  const totalFormatted = formatValue(total, format, unit)
  const valueText      = `${usedFormatted} of ${totalFormatted} used (${pct}%)`

  return (
    <div
      data-slot="credit-meter"
      className={cn("flex flex-col gap-2", className)}
    >
      {/* Label + value row */}
      <div className="flex items-start justify-between gap-2">
        {label && (
          <span className="text-[12px] text-muted-foreground leading-5">{label}</span>
        )}
        <div className="ml-auto flex items-baseline gap-1">
          <span className={cn("font-mono text-[13px] font-semibold tabular-nums", toneText[tone])}>
            {usedFormatted}
          </span>
          <span className="text-[12px] text-muted-foreground tabular-nums font-mono">
            of {totalFormatted}
          </span>
        </div>
      </div>

      {/* Bar with threshold tick marks */}
      <div className="relative">
        <div
          role="meter"
          aria-label={label ?? "Usage"}
          aria-valuenow={used}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuetext={valueText}
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn("h-full rounded-full transition-[width] duration-300", toneBar[tone])}
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Warning threshold tick */}
        <span
          aria-hidden
          className="pointer-events-none absolute top-[-1px] bottom-[-1px] w-px opacity-60"
          style={{
            left: `${warningThreshold * 100}%`,
            backgroundColor: "var(--warning)",
          }}
        />
        {/* Error threshold tick */}
        <span
          aria-hidden
          className="pointer-events-none absolute top-[-1px] bottom-[-1px] w-px opacity-60"
          style={{
            left: `${errorThreshold * 100}%`,
            backgroundColor: "var(--error)",
          }}
        />
      </div>

      {/* Meta row */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-faint tabular-nums">{pct}% used</span>
        {resetsOn && (
          <span className="text-[11px] text-faint">Resets {resetsOn}</span>
        )}
      </div>
    </div>
  )
}
