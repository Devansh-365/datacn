"use client"

import * as React from "react"
import { CronExpressionParser } from "cron-parser"
import cronstrue from "cronstrue"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"

// ─── Types ────────────────────────────────────────────────────────────────────

type FieldMode = "every" | "specific" | "range" | "step"

interface CronField {
  mode: FieldMode
  value: string
  rangeStart: string
  rangeEnd: string
  step: string
}

interface FieldDef {
  id: string
  label: string
  min: number
  max: number
}

export interface CronBuilderProps {
  /** Cron expression string. Default: "* * * * *". */
  value?: string
  onChange?: (cron: string) => void
  /** Show plain English translation. Default: true. */
  showHumanReadable?: boolean
  /** Show next N run times. Default: 5. Pass false to hide. */
  showNextRuns?: boolean | number
  /** Quick-select presets. */
  presets?: Array<{ label: string; cron: string }>
  /** Timezone for next-run calculations. Defaults to the user's local timezone. */
  timezone?: string
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function CronBuilderSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="cron-builder-skeleton"
      className={cn("flex flex-col gap-4 rounded-lg border bg-card p-4", className)}
    >
      <span className="sr-only">Loading ...</span>
      {/* human-readable placeholder */}
      <Skeleton className="h-5 w-56" />
      {/* 5 field token buttons */}
      <div className="flex gap-1.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 flex-1 rounded-md" />
        ))}
      </div>
      {/* expression input */}
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-9 w-full rounded-md" />
      </div>
      {/* presets row */}
      <div className="flex gap-1.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-6 w-20 rounded-full" />
        ))}
      </div>
    </div>
  )
}

// ─── Constants ────────────────────────────────────────────────────────────────

const FIELD_DEFS: FieldDef[] = [
  { id: "minute",     label: "Minute",  min: 0, max: 59 },
  { id: "hour",       label: "Hour",    min: 0, max: 23 },
  { id: "dayOfMonth", label: "Day",     min: 1, max: 31 },
  { id: "month",      label: "Month",   min: 1, max: 12 },
  { id: "dayOfWeek",  label: "Weekday", min: 0, max: 6  },
]

// weekday toggle chips: Mon=1 … Sat=6, Sun=0 (standard cron)
const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const
const WEEKDAY_VALUES = [1, 2, 3, 4, 5, 6, 0] as const

// month toggle chips: Jan=1 … Dec=12
const MONTH_LABELS  = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"] as const
const MONTH_VALUES  = [1,2,3,4,5,6,7,8,9,10,11,12] as const

const DEFAULT_PRESETS: Array<{ label: string; cron: string }> = [
  { label: "Every minute",  cron: "* * * * *"   },
  { label: "Every hour",    cron: "0 * * * *"   },
  { label: "Daily midnight",cron: "0 0 * * *"   },
  { label: "Daily 9am",     cron: "0 9 * * *"   },
  { label: "Weekdays 9am",  cron: "0 9 * * 1-5" },
  { label: "Weekly Mon",    cron: "0 9 * * 1"   },
  { label: "Monthly 1st",   cron: "0 0 1 * *"   },
]

const DEFAULT_FIELD: CronField = {
  mode: "every", value: "", rangeStart: "", rangeEnd: "", step: "",
}

const MODE_LABELS: Record<FieldMode, string> = {
  every:    "Every",
  specific: "At",
  range:    "Range",
  step:     "Step",
}

// ─── Pure helpers ─────────────────────────────────────────────────────────────

function fieldToExpr(f: CronField): string {
  switch (f.mode) {
    case "every":    return "*"
    case "specific": return f.value.trim() || "*"
    case "range":    return `${f.rangeStart || "0"}-${f.rangeEnd || "0"}`
    case "step": {
      const base = f.rangeStart && f.rangeEnd ? `${f.rangeStart}-${f.rangeEnd}` : "*"
      return `${base}/${f.step || "1"}`
    }
  }
}

function exprToField(expr: string): CronField {
  if (!expr || expr === "*" || expr === "?") return { ...DEFAULT_FIELD }
  if (expr.includes("/")) {
    const slashIdx = expr.lastIndexOf("/")
    const base = expr.slice(0, slashIdx)
    const step = expr.slice(slashIdx + 1)
    if (base === "*") return { mode: "step", value: "", rangeStart: "", rangeEnd: "", step }
    if (base.includes("-")) {
      const [start, end] = base.split("-")
      return { mode: "step", value: "", rangeStart: start, rangeEnd: end, step }
    }
    return { mode: "step", value: "", rangeStart: base, rangeEnd: "", step }
  }
  if (expr.includes("-") && !expr.includes(",")) {
    const [start, end] = expr.split("-")
    return { mode: "range", value: "", rangeStart: start, rangeEnd: end, step: "" }
  }
  return { mode: "specific", value: expr, rangeStart: "", rangeEnd: "", step: "" }
}

function buildExpression(fields: CronField[]): string {
  return fields.map(fieldToExpr).join(" ")
}

function parseExpressionFields(expr: string): CronField[] {
  const parts = expr.trim().split(/\s+/)
  if (parts.length < 5) return FIELD_DEFS.map(() => ({ ...DEFAULT_FIELD }))
  return parts.slice(0, 5).map(exprToField)
}

function humanize(expression: string): string | null {
  try {
    return cronstrue.toString(expression)
  } catch {
    return null
  }
}

function getNextRuns(expression: string, n: number, tz?: string): Date[] {
  try {
    const opts: { tz?: string } = {}
    if (tz) opts.tz = tz
    const expr = CronExpressionParser.parse(expression, opts)
    const runs: Date[] = []
    for (let i = 0; i < n; i++) {
      const d = expr.next() as unknown as { getTime(): number; toDate?(): Date }
      runs.push(d.toDate ? d.toDate() : new Date(d.getTime()))
    }
    return runs
  } catch {
    return []
  }
}

function isValidExpression(expression: string): boolean {
  try {
    CronExpressionParser.parse(expression)
    return true
  } catch {
    return false
  }
}

function formatAbsoluteDate(date: Date, tz?: string): string {
  try {
    return date.toLocaleString("en-US", {
      weekday: "short",
      month:   "short",
      day:     "numeric",
      hour:    "2-digit",
      minute:  "2-digit",
      timeZone: tz,
    })
  } catch {
    return date.toLocaleString()
  }
}

function getRelativeTime(date: Date): string {
  const diff = date.getTime() - Date.now()
  const mins  = Math.round(diff / 60_000)
  const hours = Math.round(diff / 3_600_000)
  const days  = Math.round(diff / 86_400_000)
  if (mins  < 1)  return "now"
  if (mins  < 60) return `in ${mins} min`
  if (hours < 24) return `in ${hours} hr`
  return `in ${days} day${days !== 1 ? "s" : ""}`
}

// ─── Field editor ─────────────────────────────────────────────────────────────

function FieldEditor({
  def,
  field,
  onChange,
}: {
  def: FieldDef
  field: CronField
  onChange: (f: CronField) => void
}) {
  const inputCls = "h-8 w-16 px-1.5 text-center font-mono text-[12px]"
  const setMode  = (mode: FieldMode) => onChange({ ...field, mode })
  const set      = (patch: Partial<CronField>) => onChange({ ...field, ...patch })

  const isWeekday = def.id === "dayOfWeek"
  const isMonth   = def.id === "month"

  // Parse comma-separated specific values into a Set for chip toggles
  const selectedValues = React.useMemo(() => {
    if (field.mode !== "specific") return new Set<number>()
    const nums = field.value.split(",").map((v) => parseInt(v, 10)).filter((v) => !isNaN(v))
    return new Set(nums)
  }, [field.mode, field.value])

  const toggleChip = (val: number) => {
    const next = new Set(selectedValues)
    if (next.has(val)) next.delete(val)
    else next.add(val)
    const sorted = Array.from(next).sort((a, b) => a - b)
    set({ value: sorted.join(",") || "" })
  }

  return (
    <div className="rounded-md border border-border/60 bg-card p-3">
      {/* Mode segmented control */}
      <div className="mb-3 inline-flex h-7 items-center gap-0.5 rounded-md border border-border/60 bg-control p-0.5">
        {(["every", "specific", "range", "step"] as FieldMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={field.mode === m}
            className={cn(
              "h-6 rounded px-2.5 text-[12px] leading-none transition-[color,background-color] duration-150",
              field.mode === m
                ? "bg-surface-raised text-foreground shadow-[0_0_0_1px_var(--border)]"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>

      {/* Value inputs per mode */}
      <div className="flex flex-wrap items-center gap-2">
        {field.mode === "every" && (
          <span className="text-[12px] text-muted-foreground">
            Runs on every {def.label.toLowerCase()}.
          </span>
        )}

        {field.mode === "specific" && (isWeekday || isMonth) && (
          <div className="flex flex-wrap gap-1">
            {(isWeekday ? WEEKDAY_LABELS : MONTH_LABELS).map((label, idx) => {
              const val    = isWeekday ? WEEKDAY_VALUES[idx] : MONTH_VALUES[idx]
              const active = selectedValues.has(val)
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleChip(val)}
                  className={cn(
                    "h-6 rounded-md px-2 text-[11px] font-medium transition-[color,background-color,border-color] duration-150",
                    active
                      ? "border border-brand-soft bg-brand-soft text-brand-text"
                      : "border border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              )
            })}
          </div>
        )}

        {field.mode === "specific" && !isWeekday && !isMonth && (
          <Input
            value={field.value}
            onChange={(e) => set({ value: e.target.value })}
            placeholder={String(def.min)}
            aria-label={`${def.label} value`}
            className={inputCls}
          />
        )}

        {field.mode === "range" && (
          <div className="flex items-center gap-1.5">
            <Input
              value={field.rangeStart}
              onChange={(e) => set({ rangeStart: e.target.value })}
              placeholder={String(def.min)}
              aria-label={`${def.label} range start`}
              className={inputCls}
            />
            <span className="text-[11px] text-muted-foreground">to</span>
            <Input
              value={field.rangeEnd}
              onChange={(e) => set({ rangeEnd: e.target.value })}
              placeholder={String(def.max)}
              aria-label={`${def.label} range end`}
              className={inputCls}
            />
          </div>
        )}

        {field.mode === "step" && (
          <div className="flex items-center gap-1.5">
            <Input
              value={field.rangeStart}
              onChange={(e) => set({ rangeStart: e.target.value })}
              placeholder="*"
              aria-label={`${def.label} step start`}
              className={inputCls}
            />
            <span className="text-[11px] text-muted-foreground">every</span>
            <Input
              value={field.step}
              onChange={(e) => set({ step: e.target.value })}
              placeholder="1"
              aria-label={`${def.label} step`}
              className={inputCls}
            />
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function CronBuilder({
  value: valueProp = "* * * * *",
  onChange,
  showHumanReadable = true,
  showNextRuns = 5,
  presets = DEFAULT_PRESETS,
  timezone,
  loading = false,
  className,
}: CronBuilderProps) {
  const [fields,      setFields     ] = React.useState<CronField[]>(() => parseExpressionFields(valueProp))
  const [rawInput,    setRawInput   ] = React.useState(valueProp)
  const [activeField, setActiveField] = React.useState<number | null>(null)

  const canonicalExpr = React.useMemo(() => buildExpression(fields), [fields])

  // Keep raw input synced when fields change (adjusting state during render,
  // so there is no extra effect pass)
  const [syncedExpr, setSyncedExpr] = React.useState(canonicalExpr)
  if (syncedExpr !== canonicalExpr) {
    setSyncedExpr(canonicalExpr)
    setRawInput(canonicalExpr)
  }

  // Propagate validated changes to parent
  const prevExprRef = React.useRef(canonicalExpr)
  React.useEffect(() => {
    if (prevExprRef.current !== canonicalExpr) {
      prevExprRef.current = canonicalExpr
      onChange?.(canonicalExpr)
    }
  }, [canonicalExpr, onChange])

  const isValid     = isValidExpression(canonicalExpr)
  const description = React.useMemo(() => humanize(canonicalExpr), [canonicalExpr])
  const nextRunCount = showNextRuns === false ? 0 : showNextRuns === true ? 5 : showNextRuns
  const nextRuns = React.useMemo(
    () => (isValid ? getNextRuns(canonicalExpr, nextRunCount, timezone) : []),
    [canonicalExpr, isValid, nextRunCount, timezone],
  )
  const tz = timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone

  const applyExpression = (expr: string) => {
    setFields(parseExpressionFields(expr))
    setRawInput(expr)
    setActiveField(null)
  }

  const handleRawChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setRawInput(val)
    const parts = val.trim().split(/\s+/)
    if (parts.length === 5 && isValidExpression(val)) {
      setFields(parseExpressionFields(val))
    }
  }

  const handleFieldChange = (index: number, f: CronField) => {
    setFields((prev) => {
      const next = [...prev]
      next[index] = f
      return next
    })
  }

  const exprTokens = canonicalExpr.split(" ")
  const rawHasFiveTokens = rawInput.trim().split(/\s+/).length >= 5

  if (loading) return <CronBuilderSkeleton className={className} />

  return (
    <div
      data-slot="cron-builder"
      className={cn("flex flex-col gap-4 rounded-lg border bg-card p-4 text-[13px]", className)}
    >
      {/* Plain-English reading — the focal heading */}
      {showHumanReadable && (
        <div
          id="cron-human"
          aria-live="polite"
          aria-atomic
          className={cn(
            "text-[15px] font-medium leading-tight",
            isValid ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {isValid && description ? description : "Enter a valid expression below."}
        </div>
      )}

      {/* Five clickable expression tokens */}
      <div
        role="group"
        aria-label="Cron expression fields"
        className="flex gap-1.5"
      >
        {FIELD_DEFS.map((def, i) => {
          const token    = exprTokens[i] ?? "*"
          const isActive = activeField === i
          return (
            <button
              key={def.id}
              type="button"
              onClick={() => setActiveField(isActive ? null : i)}
              aria-pressed={isActive}
              aria-label={`${def.label}: ${token}`}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md border py-2.5 transition-[color,background-color,border-color] duration-150",
                isActive
                  ? "border-brand bg-brand-soft"
                  : "border-border bg-control hover:border-foreground/20 hover:bg-surface-raised",
              )}
            >
              <span
                className={cn(
                  "font-mono text-[15px] font-semibold leading-none tabular-nums",
                  isActive ? "text-brand-text" : "text-foreground",
                )}
              >
                {token}
              </span>
              <span
                className={cn(
                  "text-[10px] font-medium uppercase tracking-wide leading-none",
                  isActive ? "text-brand-text/70" : "text-faint",
                )}
              >
                {def.label}
              </span>
            </button>
          )
        })}
      </div>

      {/* Inline field editor — appears below tokens when one is selected */}
      {activeField !== null && (
        <FieldEditor
          def={FIELD_DEFS[activeField]}
          field={fields[activeField] ?? DEFAULT_FIELD}
          onChange={(f) => handleFieldChange(activeField, f)}
        />
      )}

      {/* Raw expression input */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="cron-raw"
          className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
        >
          Expression
        </label>
        <Input
          id="cron-raw"
          value={rawInput}
          onChange={handleRawChange}
          aria-invalid={!isValid && rawHasFiveTokens}
          aria-label="Cron expression"
          aria-describedby="cron-human"
          className={cn(
            "font-mono text-[13px]",
            !isValid && rawHasFiveTokens && "border-error focus-visible:border-error",
          )}
          placeholder="* * * * *"
          spellCheck={false}
        />
        {!isValid && rawHasFiveTokens && (
          <p role="alert" className="text-[12px] text-error">
            Invalid cron expression.
          </p>
        )}
      </div>

      {/* Presets — single scrollable row */}
      {presets.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {presets.map((p) => (
            <button
              key={p.cron}
              type="button"
              onClick={() => applyExpression(p.cron)}
              aria-pressed={canonicalExpr === p.cron}
              className={cn(
                "inline-flex h-6 shrink-0 items-center rounded-full border px-3 text-[11px] whitespace-nowrap transition-[color,background-color,border-color] duration-150",
                canonicalExpr === p.cron
                  ? "border-brand-soft bg-brand-soft text-brand-text"
                  : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* Next runs — relative + absolute, timezone shown once */}
      {showNextRuns !== false && nextRuns.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Next {nextRuns.length} run{nextRuns.length !== 1 ? "s" : ""} · {tz}
          </p>
          <ol
            className="flex flex-col divide-y divide-border/40"
            aria-label="Next scheduled runs"
          >
            {nextRuns.map((date, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3 py-1.5">
                <span className="font-mono text-[12px] text-foreground tabular-nums">
                  {formatAbsoluteDate(date, timezone)}
                </span>
                <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                  {getRelativeTime(date)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
