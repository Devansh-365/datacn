"use client"

import * as React from "react"
import { useVirtualizer } from "@tanstack/react-virtual"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowsClockwiseIcon,
  MagnifyingGlassIcon,
  MinusCircleIcon,
  PlusCircleIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"

// ─── Types ───────────────────────────────────────────────────────────────────

export type ChangeType = "added" | "removed" | "changed"

export interface FieldChange {
  field: string
  oldValue: unknown
  newValue: unknown
}

export interface ChangeEvent {
  id: string
  type: ChangeType
  /** The identifying value for this item (e.g. the product name or URL). */
  itemKey: string
  timestamp: string
  /** Changed fields — only present when type is "changed". */
  changes?: FieldChange[]
  /** Full item after the change. Present for "added" and "changed". */
  current?: Record<string, unknown>
  /** Full item before the change. Present for "removed" and "changed". */
  previous?: Record<string, unknown>
}

/** Per-field display configuration. */
export interface FieldFormatter {
  /** Column header label. Defaults to the field name. */
  label?: string
  /** Format a raw value for display. */
  format?: (value: unknown) => string
}

export interface ChangeFeedProps {
  /** Change events from detectChanges() or any structured source. */
  events: ChangeEvent[]
  /** Name of the field that identifies each item (shown in the first column). */
  keyField: string
  /**
   * Restrict the type filter to these change types on first render.
   * Default: all three types visible.
   */
  typeFilter?: ChangeType[]
  /**
   * Which fields to surface in the field-level diff, plus optional display
   * configuration per field. When omitted, all changed fields are shown.
   */
  fields?: Record<string, FieldFormatter>
  /** Show a search bar across item keys and field values. Default true. */
  searchable?: boolean
  /** Switch to virtual rendering when the filtered list exceeds this count. Default 200. */
  virtualizeThreshold?: number
  /** Called when any event row is clicked. */
  onEventClick?: (event: ChangeEvent) => void
  /** Render the skeleton instead of the feed. */
  loading?: boolean
  className?: string
}

// ─── Constants ───────────────────────────────────────────────────────────────

const ALL_TYPES: ChangeType[] = ["added", "removed", "changed"]

const TYPE_LABELS: Record<ChangeType, string> = {
  added: "Added",
  removed: "Removed",
  changed: "Changed",
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatValue(value: unknown, fmt?: (v: unknown) => string): string {
  if (fmt) return fmt(value)
  if (value === null || value === undefined) return "(empty)"
  if (typeof value === "boolean") return value ? "true" : "false"
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

function numericDelta(
  oldVal: unknown,
  newVal: unknown,
): { pct: number; dir: "up" | "down" } | null {
  if (typeof oldVal !== "number" || typeof newVal !== "number") return null
  if (oldVal === 0) return null
  const pct = ((newVal - oldVal) / Math.abs(oldVal)) * 100
  if (pct === 0) return null
  return { pct: Math.abs(pct), dir: pct > 0 ? "up" : "down" }
}

function formatTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function ChangeFeedSkeleton({ className }: { className?: string }) {
  return (
    <div
      data-slot="change-feed-skeleton"
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground",
        className,
      )}
      aria-busy="true"
      aria-label="Loading change feed"
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/60 px-3 py-2">
        <Skeleton className="h-6 w-16 rounded-md" />
        <Skeleton className="h-6 w-20 rounded-md" />
        <Skeleton className="h-6 w-20 rounded-md" />
        <Skeleton className="ml-auto h-6 w-36 rounded-md" />
      </div>
      {/* Rows */}
      {Array.from({ length: 7 }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col gap-1.5 border-b border-border/40 px-3 py-2.5 last:border-0"
        >
          <div className="flex items-center gap-2">
            <Skeleton className="size-4 shrink-0 rounded-full" />
            <Skeleton className="h-4 w-40 rounded" />
            <Skeleton className="ml-auto h-3.5 w-24 rounded" />
          </div>
          {i % 3 === 1 && (
            <div className="ml-6 flex flex-col gap-1">
              <Skeleton className="h-3 w-56 rounded" />
              <Skeleton className="h-3 w-44 rounded" />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Type icon ────────────────────────────────────────────────────────────────

function TypeIcon({
  type,
  className,
}: {
  type: ChangeType
  className?: string
}) {
  const base = cn("size-4 shrink-0", className)
  if (type === "added")
    return (
      <PlusCircleIcon
        className={cn(base, "text-success")}
        weight="bold"
        aria-hidden
      />
    )
  if (type === "removed")
    return (
      <MinusCircleIcon
        className={cn(base, "text-error")}
        weight="bold"
        aria-hidden
      />
    )
  return (
    <ArrowsClockwiseIcon
      className={cn(base, "text-warning")}
      weight="bold"
      aria-hidden
    />
  )
}

// ─── Field diff row ───────────────────────────────────────────────────────────

function FieldDiffRow({
  change,
  fmt,
}: {
  change: FieldChange
  fmt?: FieldFormatter
}) {
  const delta = numericDelta(change.oldValue, change.newValue)
  const oldStr = formatValue(change.oldValue, fmt?.format)
  const newStr = formatValue(change.newValue, fmt?.format)
  const label = fmt?.label ?? change.field

  return (
    <div className="flex items-baseline gap-1 py-0.5 text-xs">
      <span className="w-24 shrink-0 truncate font-medium text-muted-foreground">
        {label}
      </span>
      <span
        className="shrink-0 text-faint"
        aria-hidden
      >
        →
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-1">
        <span className="truncate text-muted-foreground line-through">{oldStr}</span>
        <span className="truncate text-foreground">{newStr}</span>
        {delta && (
          <span
            className="ml-0.5 flex shrink-0 items-center gap-0.5 tabular-nums text-muted-foreground"
            aria-label={`${delta.dir === "down" ? "decreased" : "increased"} by ${delta.pct.toFixed(0)} percent`}
          >
            {delta.dir === "down" ? (
              <ArrowDownIcon className="size-3" weight="bold" aria-hidden />
            ) : (
              <ArrowUpIcon className="size-3" weight="bold" aria-hidden />
            )}
            {delta.pct.toFixed(0)}%
          </span>
        )}
      </span>
    </div>
  )
}

// ─── Event row ────────────────────────────────────────────────────────────────

function EventRow({
  event,
  fields,
  onClick,
}: {
  event: ChangeEvent
  fields?: Record<string, FieldFormatter>
  onClick?: (event: ChangeEvent) => void
}) {
  const visibleChanges = React.useMemo(() => {
    if (!event.changes?.length) return []
    if (!fields) return event.changes
    return event.changes.filter((c) => c.field in fields)
  }, [event.changes, fields])

  const isInteractive = Boolean(onClick)

  return (
    <div
      role="listitem"
      data-event-id={event.id}
      data-event-type={event.type}
      className={cn(
        "flex flex-col gap-1 border-b border-border/40 px-3 py-2.5 last:border-0",
        isInteractive &&
          "cursor-pointer motion-safe:transition-colors hover:bg-muted/30 focus-visible:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand/40",
      )}
      tabIndex={isInteractive ? 0 : undefined}
      onClick={() => onClick?.(event)}
      onKeyDown={(e) => {
        if (isInteractive && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault()
          onClick!(event)
        }
      }}
      aria-label={`${TYPE_LABELS[event.type]}: ${event.itemKey}`}
    >
      {/* Main line */}
      <div className="flex items-center gap-2 text-sm">
        <TypeIcon type={event.type} />
        <span className="sr-only">{TYPE_LABELS[event.type]}:</span>
        <span className="min-w-0 flex-1 truncate font-medium text-foreground">
          {event.itemKey}
        </span>
        <time
          dateTime={event.timestamp}
          className="shrink-0 text-xs text-muted-foreground tabular-nums"
        >
          {formatTimestamp(event.timestamp)}
        </time>
      </div>

      {/* Field-level diff for changed events */}
      {event.type === "changed" && visibleChanges.length > 0 && (
        <div
          className="ml-6 flex flex-col gap-0"
          role="list"
          aria-label={`Field changes for ${event.itemKey}`}
        >
          {visibleChanges.map((change) => (
            <div key={change.field} role="listitem">
              <FieldDiffRow change={change} fmt={fields?.[change.field]} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Type filter toggle ───────────────────────────────────────────────────────

function TypeToggle({
  type,
  active,
  count,
  onClick,
}: {
  type: ChangeType
  active: boolean
  count: number
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={active}
      aria-label={`${TYPE_LABELS[type]}: ${count} ${count === 1 ? "event" : "events"}`}
      onClick={onClick}
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-md px-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 motion-safe:transition-colors",
        active
          ? type === "added"
            ? "bg-success/15 text-success"
            : type === "removed"
              ? "bg-error/15 text-error"
              : "bg-warning/15 text-warning"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {type === "added" && (
        <PlusCircleIcon className="size-3" weight="bold" aria-hidden />
      )}
      {type === "removed" && (
        <MinusCircleIcon className="size-3" weight="bold" aria-hidden />
      )}
      {type === "changed" && (
        <ArrowsClockwiseIcon className="size-3" weight="bold" aria-hidden />
      )}
      {TYPE_LABELS[type]}
      <span className="tabular-nums opacity-70">{count}</span>
    </button>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ChangeFeed({
  events,
  keyField,
  typeFilter: initialTypeFilter,
  fields,
  searchable = true,
  virtualizeThreshold = 200,
  onEventClick,
  loading = false,
  className,
}: ChangeFeedProps) {
  const [activeTypes, setActiveTypes] = React.useState<Set<ChangeType>>(
    () => new Set(initialTypeFilter ?? ALL_TYPES),
  )
  const [query, setQuery] = React.useState("")
  const scrollRef = React.useRef<HTMLDivElement>(null)

  const typeCounts = React.useMemo<Record<ChangeType, number>>(() => {
    const counts: Record<ChangeType, number> = { added: 0, removed: 0, changed: 0 }
    for (const ev of events) counts[ev.type]++
    return counts
  }, [events])

  const filtered = React.useMemo(() => {
    let result = events.filter((ev) => activeTypes.has(ev.type))
    const q = query.trim().toLowerCase()
    if (q) {
      result = result.filter((ev) => {
        if (ev.itemKey.toLowerCase().includes(q)) return true
        if (
          ev.changes?.some(
            (c) =>
              c.field.toLowerCase().includes(q) ||
              String(c.oldValue).toLowerCase().includes(q) ||
              String(c.newValue).toLowerCase().includes(q),
          )
        )
          return true
        return false
      })
    }
    return result
  }, [events, activeTypes, query])

  const shouldVirtualize = filtered.length > virtualizeThreshold

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 48,
    overscan: 10,
    enabled: shouldVirtualize,
  })

  if (loading) return <ChangeFeedSkeleton className={className} />

  const toggleType = (type: ChangeType) => {
    setActiveTypes((prev) => {
      const next = new Set(prev)
      if (next.has(type)) {
        // Always keep at least one type active
        if (next.size > 1) next.delete(type)
      } else {
        next.add(type)
      }
      return next
    })
  }

  return (
    <div
      data-slot="change-feed"
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground",
        className,
      )}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 px-3 py-2">
        <div
          role="group"
          aria-label="Filter by change type"
          className="flex items-center gap-1"
        >
          {ALL_TYPES.map((type) => (
            <TypeToggle
              key={type}
              type={type}
              active={activeTypes.has(type)}
              count={typeCounts[type]}
              onClick={() => toggleType(type)}
            />
          ))}
        </div>

        {searchable && (
          <div className="relative ml-auto flex items-center">
            <MagnifyingGlassIcon
              className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              aria-label="Search change events"
              placeholder="Search…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-6 w-36 pl-6 text-xs"
            />
          </div>
        )}

        <span
          aria-live="polite"
          className={cn(
            "text-xs tabular-nums text-muted-foreground",
            !searchable && "ml-auto",
            searchable && "ml-1",
          )}
        >
          {filtered.length} {filtered.length === 1 ? "event" : "events"}
        </span>
      </div>

      {/* Feed body */}
      <div
        ref={scrollRef}
        role="list"
        aria-label={`Change feed keyed by ${keyField}`}
        aria-rowcount={shouldVirtualize ? filtered.length : undefined}
        className="overflow-auto"
        style={{ maxHeight: "520px" }}
      >
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center px-4 py-10 text-sm text-muted-foreground">
            {events.length === 0
              ? "No changes detected between runs."
              : "No events match the current filter."}
          </div>
        ) : shouldVirtualize ? (
          <div
            style={{ height: virtualizer.getTotalSize(), position: "relative" }}
          >
            {virtualizer.getVirtualItems().map((item) => {
              const event = filtered[item.index]!
              return (
                <div
                  key={event.id}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    transform: `translateY(${item.start}px)`,
                  }}
                >
                  <EventRow event={event} fields={fields} onClick={onEventClick} />
                </div>
              )
            })}
          </div>
        ) : (
          filtered.map((event) => (
            <EventRow
              key={event.id}
              event={event}
              fields={fields}
              onClick={onEventClick}
            />
          ))
        )}
      </div>

      {/* Footer: total vs visible */}
      {filtered.length > 0 && events.length !== filtered.length && (
        <div className="border-t border-border/60 px-3 py-1.5 text-xs text-muted-foreground">
          Showing {filtered.length} of {events.length} events
        </div>
      )}
    </div>
  )
}
