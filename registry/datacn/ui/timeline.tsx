"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

export type TimelineStatus = "success" | "error" | "warning" | "info" | "pending" | "running"

export interface TimelineEvent {
  id: string
  timestamp: Date | string
  title: string
  description?: string
  status?: TimelineStatus
  icon?: React.ReactNode
  metadata?: Record<string, unknown>
  children?: React.ReactNode
}

export interface TimelineProps {
  events: TimelineEvent[]
  orientation?: "vertical" | "horizontal"
  maxHeight?: string | number
  /** Show a loading skeleton instead of content. Default false. */
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function TimelineSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="timeline-skeleton"
      className={cn("relative flex flex-col", className)}
    >
      <span className="sr-only">Loading timeline...</span>
      <ol className="flex flex-col">
        {[100, 140, 80, 120, 90].map((w, i) => (
          <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
            {/* Dot + connector */}
            <div className="relative flex flex-col items-center">
              <div className="mt-1 flex size-5 shrink-0 items-center justify-center">
                <Skeleton className="size-2.5 rounded-full" />
              </div>
              {i < 4 && (
                <div className="absolute top-5 bottom-0 left-1/2 w-px -translate-x-1/2 bg-border/40" aria-hidden />
              )}
            </div>
            {/* Content */}
            <div className="flex flex-1 flex-col gap-1 pb-1">
              <div className="flex items-baseline gap-2">
                <Skeleton className="h-3.5 rounded-sm" style={{ width: w }} />
                <Skeleton className="h-3 w-10 rounded-sm opacity-60" />
              </div>
              {i % 2 === 0 && <Skeleton className="h-3 w-48 rounded-sm opacity-60" />}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Status dot config
// ---------------------------------------------------------------------------

const statusDot: Record<TimelineStatus, { ring: string; fill: string; label: string; pulse: boolean }> = {
  success: { ring: "ring-success/40",          fill: "bg-success",          label: "Success", pulse: false },
  error:   { ring: "ring-error/40",            fill: "bg-error",            label: "Error",   pulse: false },
  warning: { ring: "ring-warning/40",          fill: "bg-warning",          label: "Warning", pulse: false },
  info:    { ring: "ring-info/30",             fill: "bg-info",             label: "Info",    pulse: false },
  pending: { ring: "ring-muted-foreground/20", fill: "bg-muted-foreground", label: "Pending", pulse: false },
  running: { ring: "ring-brand/40",            fill: "bg-brand",            label: "Running", pulse: true  },
}

// ---------------------------------------------------------------------------
// Time helpers
// ---------------------------------------------------------------------------

function relativeTime(date: Date): string {
  const diff = (date.getTime() - Date.now()) / 1000
  const abs = Math.abs(diff)
  const past = diff < 0
  if (abs < 60)    return past ? "just now" : "in a moment"
  if (abs < 3600)  { const m = Math.round(abs / 60);  return past ? `${m}m ago` : `in ${m}m` }
  if (abs < 86400) { const h = Math.round(abs / 3600); return past ? `${h}h ago` : `in ${h}h` }
  const d = Math.round(abs / 86400); return past ? `${d}d ago` : `in ${d}d`
}

function absoluteTime(date: Date): string {
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" })
}

function formatGap(ms: number): string {
  if (ms <= 0) return ""
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const rem = s % 60
  if (m < 60) return rem > 0 ? `${m}m ${rem}s` : `${m}m`
  const h = Math.floor(m / 60)
  const remM = m % 60
  return remM > 0 ? `${h}h ${remM}m` : `${h}h`
}

// ---------------------------------------------------------------------------
// Status dot
// ---------------------------------------------------------------------------

function StatusDot({ status, size = "md" }: { status: TimelineStatus; size?: "sm" | "md" }) {
  const cfg = statusDot[status]
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 rounded-full ring-2 ring-offset-1 ring-offset-card",
        cfg.ring,
        cfg.fill,
        size === "sm" ? "size-2" : "size-2.5",
        cfg.pulse && "motion-safe:animate-pulse"
      )}
    >
      <span className="sr-only">{cfg.label}</span>
    </span>
  )
}

// ---------------------------------------------------------------------------
// Metadata chips
// ---------------------------------------------------------------------------

function MetadataChips({ metadata }: { metadata: Record<string, unknown> }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {Object.entries(metadata).map(([k, v]) => (
        <span
          key={k}
          className="inline-flex items-center gap-1 rounded-sm border border-border/40 bg-control px-1.5 py-0.5"
        >
          <span className="font-mono text-[10px] text-faint">{k}</span>
          <span className="text-[10px] text-faint/40">=</span>
          <span className="font-mono text-[10px] text-muted-foreground">
            {Array.isArray(v) ? v.join(", ") : String(v)}
          </span>
        </span>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Vertical layout
// ---------------------------------------------------------------------------

function VerticalItem({
  event,
  isLast,
  gapDuration,
}: {
  event: TimelineEvent
  isLast: boolean
  gapDuration?: string
}) {
  const ts = event.timestamp instanceof Date ? event.timestamp : new Date(event.timestamp)
  const status = event.status ?? "info"
  const isRunning = status === "running"
  const isoString = ts.toISOString()

  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {/* Left column: dot + connector */}
      <div className="relative flex flex-col items-center">
        {/* Dot container — size-5 for hit area */}
        <div className="mt-1 flex size-5 shrink-0 items-center justify-center">
          {event.icon ? (
            <span className="grid size-5 place-items-center rounded-full border border-border/60 bg-card text-[11px]">
              {event.icon}
            </span>
          ) : (
            <StatusDot status={status} />
          )}
        </div>

        {/* Connector line with optional gap duration */}
        {!isLast && (
          <div
            className="absolute top-5 bottom-0 left-1/2 flex w-6 -translate-x-1/2 flex-col items-center overflow-visible"
            aria-hidden
          >
            <span className="flex-1 w-px bg-border/50" />
            {gapDuration && (
              <span className="select-none whitespace-nowrap py-0.5 font-mono text-[10px] text-faint tabular-nums">
                {gapDuration}
              </span>
            )}
            {gapDuration && <span className="h-2 w-px bg-border/50" />}
          </div>
        )}
      </div>

      {/* Right column: content */}
      <div className={cn(
        "min-w-0 flex-1 pb-1",
        isRunning && "rounded-sm"
      )}>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p className={cn(
            "text-[13px] leading-5 text-foreground",
            isRunning ? "font-bold" : "font-semibold"
          )}>
            {event.title}
          </p>
          <time
            dateTime={isoString}
            title={absoluteTime(ts)}
            suppressHydrationWarning
            className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums"
          >
            {relativeTime(ts)}
          </time>
        </div>
        {event.description && (
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">{event.description}</p>
        )}
        {event.metadata && Object.keys(event.metadata).length > 0 && (
          <MetadataChips metadata={event.metadata} />
        )}
        {event.children && <div className="mt-2">{event.children}</div>}
      </div>
    </li>
  )
}

// ---------------------------------------------------------------------------
// Horizontal layout
// ---------------------------------------------------------------------------

function HorizontalItem({
  event,
  isFirst,
  isLast,
}: {
  event: TimelineEvent
  isFirst: boolean
  isLast: boolean
}) {
  const ts = event.timestamp instanceof Date ? event.timestamp : new Date(event.timestamp)
  const status = event.status ?? "info"
  const isoString = ts.toISOString()

  return (
    <li className="relative flex min-w-[128px] max-w-[180px] flex-1 flex-col items-center">
      {/* Top row: dot on the connector track */}
      <div className="relative z-10 flex h-6 w-full items-center justify-center">
        {event.icon ? (
          <span className="grid size-5 place-items-center rounded-full border border-border/60 bg-card text-[11px]">
            {event.icon}
          </span>
        ) : (
          <StatusDot status={status} size="sm" />
        )}
        {/* Left half-line */}
        {!isFirst && (
          <span className="absolute top-1/2 left-0 h-px w-1/2 -translate-y-1/2 bg-border/50" aria-hidden />
        )}
        {/* Right half-line */}
        {!isLast && (
          <span className="absolute top-1/2 right-0 h-px w-1/2 -translate-y-1/2 bg-border/50" aria-hidden />
        )}
      </div>

      {/* Content below dot */}
      <div className="mt-2 w-full px-1 text-center">
        <time
          dateTime={isoString}
          title={absoluteTime(ts)}
          suppressHydrationWarning
          className="block font-mono text-[10px] text-muted-foreground tabular-nums"
        >
          {relativeTime(ts)}
        </time>
        <p className="mt-0.5 line-clamp-2 text-[12px] font-semibold leading-tight text-foreground">
          {event.title}
        </p>
        {event.description && (
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
            {event.description}
          </p>
        )}
      </div>
    </li>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function Timeline({ events, orientation = "vertical", maxHeight, loading = false, className }: TimelineProps) {
  if (loading) {
    return <TimelineSkeleton className={className} />
  }

  const style: React.CSSProperties = maxHeight
    ? { maxHeight: typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight, overflowY: "auto" }
    : {}

  if (orientation === "horizontal") {
    return (
      <div
        data-slot="timeline"
        data-orientation="horizontal"
        className={cn("relative overflow-x-auto", className)}
      >
        <ol aria-label="Event timeline" className="flex min-w-max items-start gap-0 pb-2">
          {events.map((event, i) => (
            <HorizontalItem
              key={event.id}
              event={event}
              isFirst={i === 0}
              isLast={i === events.length - 1}
            />
          ))}
        </ol>
      </div>
    )
  }

  return (
    <div
      data-slot="timeline"
      data-orientation="vertical"
      className={cn("relative", className)}
      style={style}
    >
      <ol aria-label="Event timeline" className="flex flex-col">
        {events.map((event, i) => {
          const isLast = i === events.length - 1
          let gapDuration: string | undefined
          if (!isLast) {
            const thisTs = event.timestamp instanceof Date ? event.timestamp : new Date(event.timestamp)
            const nextTs = events[i + 1].timestamp instanceof Date
              ? events[i + 1].timestamp as Date
              : new Date(events[i + 1].timestamp)
            const gapMs = nextTs.getTime() - thisTs.getTime()
            if (gapMs > 0 && gapMs < 86_400_000) {
              gapDuration = formatGap(gapMs)
            }
          }
          return (
            <VerticalItem
              key={event.id}
              event={event}
              isLast={isLast}
              gapDuration={gapDuration}
            />
          )
        })}
      </ol>
    </div>
  )
}
