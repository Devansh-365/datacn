"use client"

import * as React from "react"
import { ImageIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ExtractedField {
  /** Field name shown in the right panel. */
  key: string
  /** Extracted value. */
  value: unknown
  /**
   * Bounding box of the source region, in percent of the screenshot image dimensions.
   * Optional; when absent, no highlight box is drawn.
   */
  box?: {
    x: number
    y: number
    width: number
    height: number
  }
}

export interface SourceVsExtractedProps {
  /** URL or data URI of the page screenshot shown on the left. */
  screenshot?: string
  /** Extracted fields with optional bounding boxes. */
  fields: ExtractedField[]
  /** Highlight the region on hover or focus. Default true. */
  highlightOnHover?: boolean
  /** Accessible description for the screenshot image. */
  screenshotAlt?: string
  /** Show a loading skeleton instead of content. Default false. */
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function SourceVsExtractedSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="source-vs-extracted-skeleton"
      className={cn("grid gap-3 lg:grid-cols-2", className)}
    >
      <span className="sr-only">Loading source vs extracted...</span>
      {/* Left: screenshot placeholder */}
      <Skeleton className="min-h-[220px] rounded-lg" />
      {/* Right: extracted fields list */}
      <div className="flex flex-col overflow-hidden rounded-lg border bg-card">
        <div className="border-b border-border/60 px-3 py-2">
          <Skeleton className="h-3 w-28 rounded-sm" />
        </div>
        <div className="flex flex-col gap-0 p-1.5">
          {[80, 120, 60, 140, 95, 70, 110].map((w, i) => (
            <div key={i} className="flex h-8 items-center gap-2 px-2">
              <Skeleton className="h-3 w-24 shrink-0 rounded-sm" />
              <Skeleton className="h-3 rounded-sm" style={{ width: w }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatValue(val: unknown): string {
  if (typeof val === "string") return val
  if (val === null) return "null"
  if (typeof val === "boolean") return val ? "true" : "false"
  if (typeof val === "number") return String(val)
  return JSON.stringify(val)
}

function valueClass(val: unknown): string {
  if (typeof val === "string") return "text-json-string"
  if (typeof val === "number") return "text-json-number tabular-nums"
  if (typeof val === "boolean") return "text-json-boolean"
  if (val === null) return "italic text-faint"
  return "text-foreground"
}

// ─── Component ────────────────────────────────────────────────────────────────

export function SourceVsExtracted({
  screenshot,
  fields,
  highlightOnHover = true,
  screenshotAlt = "Source page screenshot",
  loading = false,
  className,
}: SourceVsExtractedProps) {
  const [activeKey, setActiveKey] = React.useState<string | null>(null)

  if (loading) {
    return <SourceVsExtractedSkeleton className={className} />
  }

  const activate = (key: string | null) => {
    if (highlightOnHover) setActiveKey(key)
  }

  return (
    <div
      data-slot="source-vs-extracted"
      className={cn("grid gap-3 lg:grid-cols-2", className)}
    >
      {/* Left: screenshot with highlight overlays */}
      {screenshot ? (
        <div className="relative overflow-hidden rounded-lg border bg-card">
          <img
            src={screenshot}
            alt={screenshotAlt}
            className="block w-full"
            draggable={false}
          />
          {fields.map((field) => {
            if (!field.box) return null
            const { x, y, width, height } = field.box
            const isActive = activeKey === field.key
            return (
              <div
                key={field.key}
                style={{
                  position: "absolute",
                  left: `${x}%`,
                  top: `${y}%`,
                  width: `${width}%`,
                  height: `${height}%`,
                }}
                onMouseEnter={() => activate(field.key)}
                onMouseLeave={() => activate(null)}
                className="group/box cursor-default"
              >
                {/* Box outline */}
                <div
                  aria-hidden
                  className={cn(
                    "absolute inset-0 rounded-sm transition-[opacity,border-color,background-color] duration-150",
                    isActive
                      ? "border-[1.5px] border-brand bg-brand/10 opacity-100"
                      : "border-[1.5px] border-brand/40 bg-brand/5 opacity-0 group-hover/box:opacity-100"
                  )}
                />
                {/* Field key label tag */}
                {isActive && (
                  <div
                    aria-hidden
                    className="absolute -top-5 left-0 z-10 rounded-sm bg-brand px-1.5 py-0.5 font-mono text-[10px] leading-tight text-white whitespace-nowrap shadow-sm"
                  >
                    {field.key}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border bg-card">
          <div className="flex flex-col items-center gap-2 text-center">
            <ImageIcon weight="duotone" className="size-8 text-faint" />
            <span className="text-[13px] text-muted-foreground">No screenshot provided</span>
          </div>
        </div>
      )}

      {/* Right: extracted fields list */}
      <div
        className="flex flex-col overflow-hidden rounded-lg border bg-card"
        role="list"
        aria-label="Extracted fields"
      >
        <div className="border-b border-border/60 px-3 py-2 font-sans text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          Extracted fields
        </div>
        <div className="flex-1 overflow-auto p-1.5">
          {fields.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-[13px] text-muted-foreground">
              No fields extracted
            </div>
          ) : (
            fields.map((field) => {
              const isActive = activeKey === field.key
              return (
                <div
                  key={field.key}
                  role="listitem"
                  tabIndex={0}
                  onMouseEnter={() => activate(field.key)}
                  onMouseLeave={() => activate(null)}
                  onFocus={() => setActiveKey(field.key)}
                  onBlur={() => setActiveKey(null)}
                  aria-label={`${field.key}: ${formatValue(field.value)}`}
                  className={cn(
                    "flex h-8 cursor-default items-center gap-0 rounded-md px-2 font-mono text-[12.5px] outline-none transition-[color,background-color] duration-150",
                    isActive
                      ? "bg-brand-soft"
                      : "hover:bg-foreground/[0.03] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/60"
                  )}
                >
                  <span className="w-28 shrink-0 truncate text-json-key">{field.key}</span>
                  <span className="shrink-0 text-muted-foreground/60">:</span>
                  <span className={cn("ml-2 min-w-0 flex-1 truncate", valueClass(field.value))}>
                    {formatValue(field.value)}
                  </span>
                  {field.box && (
                    <span
                      aria-hidden
                      className="ml-2 shrink-0 h-1.5 w-1.5 rounded-full bg-brand/40"
                      title="Has source region"
                    />
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
