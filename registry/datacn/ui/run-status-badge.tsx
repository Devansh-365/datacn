"use client"

import * as React from "react"
import {
  CheckCircleIcon,
  CircleIcon,
  CircleNotchIcon,
  ClockIcon,
  ProhibitIcon,
  TimerIcon,
  XCircleIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

export type RunStatus =
  | "READY"
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED"
  | "TIMED_OUT"
  | "TIMING_OUT"
  | "ABORTED"
  | "ABORTING"

export type RunStatusTone = "success" | "warning" | "error" | "info" | "muted" | "running"

export interface RunStatusMetaEntry {
  label: string
  tone: RunStatusTone
  icon: React.ComponentType<{
    className?: string
    weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone"
    "aria-hidden"?: boolean | "true" | "false"
  }>
  /** Whether to show a pulse animation on the status indicator. */
  pulse: boolean
}

/** Reusable map for other components that need status label/tone/icon (e.g. RunsTable). */
export const runStatusMeta: Record<RunStatus, RunStatusMetaEntry> = {
  READY:      { label: "Ready",      tone: "info",    icon: CircleIcon,      pulse: false },
  RUNNING:    { label: "Running",    tone: "running", icon: CircleNotchIcon, pulse: true  },
  SUCCEEDED:  { label: "Succeeded",  tone: "success", icon: CheckCircleIcon, pulse: false },
  FAILED:     { label: "Failed",     tone: "error",   icon: XCircleIcon,     pulse: false },
  TIMED_OUT:  { label: "Timed out",  tone: "warning", icon: TimerIcon,       pulse: false },
  TIMING_OUT: { label: "Timing out", tone: "warning", icon: ClockIcon,       pulse: true  },
  ABORTED:    { label: "Aborted",    tone: "muted",   icon: ProhibitIcon,    pulse: false },
  ABORTING:   { label: "Aborting",   tone: "muted",   icon: ProhibitIcon,    pulse: true  },
}

const toneClasses: Record<RunStatusTone, { badge: string; icon: string }> = {
  success: {
    badge: "bg-success/10 text-success border-success/20",
    icon:  "text-success",
  },
  warning: {
    badge: "bg-warning/10 text-warning border-warning/20",
    icon:  "text-warning",
  },
  error: {
    badge: "bg-error/10 text-error border-error/20",
    icon:  "text-error",
  },
  info: {
    badge: "bg-info/10 text-info border-info/20",
    icon:  "text-info",
  },
  muted: {
    badge: "bg-muted text-muted-foreground border-transparent",
    icon:  "text-muted-foreground",
  },
  running: {
    badge: "bg-brand-soft text-brand-text border-brand/20",
    icon:  "text-brand-text",
  },
}

const sizeClasses = {
  sm: { badge: "h-5 gap-1 px-1.5 text-[11px]",   icon: "size-3"   },
  md: { badge: "h-6 gap-1.5 px-2 text-[12px]",   icon: "size-3.5" },
}

export interface RunStatusBadgeProps {
  status: RunStatus
  /** Badge size. Default "md". */
  size?: "sm" | "md"
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function RunStatusBadgeSkeleton({
  size = "md",
  className,
}: {
  size?: "sm" | "md"
  className?: string
}) {
  return (
    <span
      role="status"
      aria-busy="true"
      data-slot="run-status-badge-skeleton"
      className={cn("inline-flex items-center", className)}
    >
      <span className="sr-only">Loading ...</span>
      <Skeleton
        className={cn("w-20 rounded-full", size === "sm" ? "h-5" : "h-6")}
      />
    </span>
  )
}

export function RunStatusBadge({ status, size = "md", loading = false, className }: RunStatusBadgeProps) {
  if (loading) return <RunStatusBadgeSkeleton size={size} className={className} />
  const meta = runStatusMeta[status]
  const tone = toneClasses[meta.tone]
  const sz   = sizeClasses[size]
  const Icon = meta.icon
  const isRunning = status === "RUNNING"

  return (
    <span
      data-slot="run-status-badge"
      data-status={status}
      className={cn(
        "inline-flex items-center rounded-full border font-medium leading-none whitespace-nowrap",
        tone.badge,
        sz.badge,
        className
      )}
    >
      <Icon
        aria-hidden
        weight="duotone"
        className={cn(
          "shrink-0",
          tone.icon,
          sz.icon,
          isRunning && "animate-spin motion-reduce:animate-none",
          !isRunning && meta.pulse && "animate-pulse motion-reduce:animate-none",
        )}
      />
      <span>{meta.label}</span>
      {/* Screen-reader-only status confirmation so color is never the only signal */}
      <span className="sr-only">(status: {meta.label})</span>
    </span>
  )
}
