"use client"

import * as React from "react"
import {
  GlobeIcon,
  WrenchIcon,
  SparkleIcon,
  TableIcon,
  RobotIcon,
  PlayIcon,
  PauseIcon,
  SkipBackIcon,
  SkipForwardIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import {
  Trace,
  TraceLine,
  TraceIcon,
  TraceTitle,
  TraceDescription,
  TraceCollapsible,
  TraceCollapsibleTrigger,
  TraceCollapsibleContent,
} from "@/components/ui/trace"
import { JsonViewer } from "@/registry/datacn/ui/json-viewer"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

// ─── Types ───────────────────────────────────────────────────────────────────

export type StepKind = "agent" | "page" | "tool" | "model" | "extract"
export type StepStatus = "running" | "success" | "error" | "warning" | "pending"

export interface AgentStep {
  id: string
  kind: StepKind
  title: string
  status: StepStatus
  /** Duration in milliseconds. */
  durationMs?: number
  /** URL visited (page steps). */
  url?: string
  /** Screenshot thumbnail URL (page steps). */
  screenshot?: string
  /** Tool name (tool steps). */
  toolName?: string
  /** Tool call input payload (tool steps). */
  toolInput?: unknown
  /** Tool call output payload (tool steps). */
  toolOutput?: unknown
  /** Model name (model steps). */
  modelName?: string
  /** LLM token counts (model steps). */
  tokens?: { input: number; output: number }
  /** Cost in USD for this step (model steps). */
  costUsd?: number
  /** Extracted fields with optional CSS selector (extract steps). */
  fields?: Record<string, { value: unknown; selector?: string }>
  /** Nested child steps. */
  children?: AgentStep[]
}

export interface AgentTraceSummary {
  totalSteps: number
  durationMs: number
  tokens: { input: number; output: number }
  costUsd: number
}

export interface AgentTraceProps {
  /** Root-level steps. Children nest inside each step. */
  steps: AgentStep[]
  /** Expand all collapsible steps on first render. Default false. */
  defaultExpanded?: boolean
  /** Enable Previous / Next / Play controls for step-through replay. */
  replay?: boolean
  /** Called whenever the active step changes in replay mode. */
  onStepChange?: (step: AgentStep) => void
  /** Render the loading skeleton in place of the trace. */
  loading?: boolean
  /** Override the default cost formatter. */
  formatCost?: (usd: number) => string
  className?: string
}

// ─── Pure summary helper ──────────────────────────────────────────────────────

/**
 * Recursively sums duration, tokens, and cost across a step tree.
 * Returns totals for the entire subtree rooted at each step in `steps`.
 */
export function summarizeSteps(steps: AgentStep[]): AgentTraceSummary {
  let totalSteps = 0
  let durationMs = 0
  let inputTokens = 0
  let outputTokens = 0
  let costUsd = 0

  function walk(step: AgentStep) {
    totalSteps++
    durationMs += step.durationMs ?? 0
    if (step.tokens) {
      inputTokens += step.tokens.input
      outputTokens += step.tokens.output
    }
    costUsd += step.costUsd ?? 0
    for (const child of step.children ?? []) walk(child)
  }

  for (const step of steps) walk(step)
  return {
    totalSteps,
    durationMs,
    tokens: { input: inputTokens, output: outputTokens },
    costUsd,
  }
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`
  const m = Math.floor(ms / 60_000)
  const s = Math.round((ms % 60_000) / 1000)
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

function defaultFormatCost(usd: number): string {
  if (usd === 0) return "$0"
  if (usd < 0.00001) return "<$0.00001"
  if (usd < 0.001) return `$${usd.toFixed(5)}`
  return `$${usd.toFixed(4)}`
}

function formatTokenPair(tokens: { input: number; output: number }): string {
  const total = tokens.input + tokens.output
  if (total >= 1000) return `${(total / 1000).toFixed(1)}k tkn`
  return `${total} tkn`
}

function buildDescription(
  step: AgentStep,
  fmt: (usd: number) => string,
): string {
  const parts: string[] = []
  const hasChildren = (step.children?.length ?? 0) > 0

  if (hasChildren) {
    const sub = summarizeSteps([step])
    if (sub.durationMs > 0) parts.push(formatDuration(sub.durationMs))
    const total = sub.tokens.input + sub.tokens.output
    if (total > 0) parts.push(formatTokenPair(sub.tokens))
    if (sub.costUsd > 0) parts.push(fmt(sub.costUsd))
  } else {
    if ((step.durationMs ?? 0) > 0) parts.push(formatDuration(step.durationMs!))
    if (step.tokens) parts.push(formatTokenPair(step.tokens))
    if ((step.costUsd ?? 0) > 0) parts.push(fmt(step.costUsd!))
  }

  return parts.join(" · ")
}

// ─── Icons ────────────────────────────────────────────────────────────────────

const KIND_ICON: Record<StepKind, React.ElementType> = {
  agent: RobotIcon,
  page: GlobeIcon,
  tool: WrenchIcon,
  model: SparkleIcon,
  extract: TableIcon,
}

const STATUS_LABEL: Record<StepStatus, string> = {
  success: "Success",
  error: "Error",
  warning: "Warning",
  running: "Running",
  pending: "Pending",
}

function toTraceStatus(
  status: StepStatus,
): "running" | "error" | "pending" | undefined {
  if (status === "running") return "running"
  if (status === "error") return "error"
  if (status === "pending") return "pending"
  return undefined
}

// ─── Flatten for replay ───────────────────────────────────────────────────────

interface FlatStep {
  step: AgentStep
  /** IDs of all ancestor steps, root-first. */
  ancestorIds: string[]
}

function flattenSteps(
  steps: AgentStep[],
  ancestors: string[] = [],
): FlatStep[] {
  const result: FlatStep[] = []
  for (const step of steps) {
    result.push({ step, ancestorIds: ancestors })
    if (step.children?.length) {
      result.push(...flattenSteps(step.children, [...ancestors, step.id]))
    }
  }
  return result
}

// ─── Whether a step has expandable detail ─────────────────────────────────────

function isExpandable(step: AgentStep): boolean {
  if ((step.children?.length ?? 0) > 0) return true
  if (step.kind === "tool" && (step.toolInput !== undefined || step.toolOutput !== undefined))
    return true
  if (step.kind === "extract" && !!step.fields) return true
  if (step.kind === "page" && !!step.screenshot) return true
  if (step.kind === "model" && !!step.tokens) return true
  return false
}

function collectExpandableIds(steps: AgentStep[]): Set<string> {
  const ids = new Set<string>()
  function walk(ss: AgentStep[]) {
    for (const s of ss) {
      if (isExpandable(s)) ids.add(s.id)
      if (s.children?.length) walk(s.children)
    }
  }
  walk(steps)
  return ids
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface TraceCtx {
  formatCostFn: (usd: number) => string
  openIds: Set<string>
  onToggle: (id: string) => void
  replayOverrides: Map<string, StepStatus>
}

const AgentTraceCtx = React.createContext<TraceCtx>({
  formatCostFn: defaultFormatCost,
  openIds: new Set(),
  onToggle: () => {},
  replayOverrides: new Map(),
})

// ─── Field grid (extract steps) ───────────────────────────────────────────────

function FieldGrid({
  fields,
}: {
  fields: Record<string, { value: unknown; selector?: string }>
}) {
  const entries = Object.entries(fields)
  const hasSelectors = entries.some(([, f]) => !!f.selector)
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[11.5px]">
        <thead>
          <tr className="border-b border-border/40">
            <th className="pb-1 pr-3 text-left font-medium text-muted-foreground/70">
              Field
            </th>
            <th className="pb-1 pr-3 text-left font-medium text-muted-foreground/70">
              Value
            </th>
            {hasSelectors && (
              <th className="pb-1 text-left font-medium text-muted-foreground/70">
                Selector
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {entries.map(([key, { value, selector }]) => (
            <tr key={key} className="border-b border-border/20 last:border-0">
              <td className="py-1 pr-3 font-mono text-json-key">{key}</td>
              <td className="py-1 pr-3 font-mono">
                {value === null ? (
                  <span className="italic text-faint">null</span>
                ) : typeof value === "boolean" ? (
                  <span className="text-json-boolean">{String(value)}</span>
                ) : typeof value === "number" ? (
                  <span className="tabular-nums text-json-number">{String(value)}</span>
                ) : (
                  <span className="text-json-string">{JSON.stringify(value)}</span>
                )}
              </td>
              {hasSelectors && (
                <td className="py-1 font-mono text-faint">{selector ?? ""}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Step detail panel ────────────────────────────────────────────────────────

function StepDetailPanel({ step }: { step: AgentStep }) {
  if (
    step.kind === "tool" &&
    (step.toolInput !== undefined || step.toolOutput !== undefined)
  ) {
    return (
      <div className="flex flex-col gap-3">
        {step.toolInput !== undefined && (
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-muted-foreground">
              Input
            </span>
            <JsonViewer
              data={step.toolInput}
              defaultExpanded={1}
              maxHeight="160px"
              searchable={false}
            />
          </div>
        )}
        {step.toolOutput !== undefined && (
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-muted-foreground">
              Output
            </span>
            <JsonViewer
              data={step.toolOutput}
              defaultExpanded={1}
              maxHeight="160px"
              searchable={false}
            />
          </div>
        )}
      </div>
    )
  }

  if (step.kind === "extract" && step.fields) {
    return <FieldGrid fields={step.fields} />
  }

  if (step.kind === "model" && step.tokens) {
    return (
      <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 font-mono text-[11.5px]">
        <span className="text-muted-foreground">model</span>
        <span className="text-foreground">{step.modelName ?? "unknown"}</span>
        <span className="text-muted-foreground">input</span>
        <span className="tabular-nums text-foreground">
          {step.tokens.input.toLocaleString()} tokens
        </span>
        <span className="text-muted-foreground">output</span>
        <span className="tabular-nums text-foreground">
          {step.tokens.output.toLocaleString()} tokens
        </span>
      </div>
    )
  }

  if (step.kind === "page" && step.screenshot) {
    return (
      <div className="flex flex-col gap-2">
        {step.url && (
          <span className="break-all font-mono text-[11px] text-muted-foreground">
            {step.url}
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={step.screenshot}
          alt={`Screenshot of ${step.url ?? "page"}`}
          className="max-h-40 w-auto rounded border border-border/60 object-top"
        />
      </div>
    )
  }

  return null
}

// ─── Step row ─────────────────────────────────────────────────────────────────

function StepRow({ step }: { step: AgentStep }) {
  const { formatCostFn, openIds, onToggle, replayOverrides } =
    React.useContext(AgentTraceCtx)

  const effectiveStatus = replayOverrides.get(step.id) ?? step.status
  const KindIcon = KIND_ICON[step.kind]
  const hasChildSteps = (step.children?.length ?? 0) > 0
  const hasDetailPanel =
    (step.kind === "tool" &&
      (step.toolInput !== undefined || step.toolOutput !== undefined)) ||
    (step.kind === "extract" && !!step.fields) ||
    (step.kind === "model" && !!step.tokens) ||
    (step.kind === "page" && !!step.screenshot)
  const canExpand = hasChildSteps || hasDetailPanel
  const isOpen = openIds.has(step.id)
  const description = buildDescription(step, formatCostFn)
  const tsStatus = toTraceStatus(effectiveStatus)

  const lineContent = (
    <TraceLine
      status={tsStatus}
      className={cn(effectiveStatus === "warning" && "text-warning")}
    >
      <span className="sr-only">{STATUS_LABEL[effectiveStatus]}: </span>
      <TraceIcon>
        <KindIcon />
      </TraceIcon>
      <TraceTitle>{step.title}</TraceTitle>
      {description && <TraceDescription>{description}</TraceDescription>}
    </TraceLine>
  )

  if (!canExpand) {
    return (
      <div
        role="treeitem"
        aria-selected={false}
        aria-label={`${step.title}, ${STATUS_LABEL[effectiveStatus]}`}
      >
        {lineContent}
      </div>
    )
  }

  return (
    <TraceCollapsible
      open={isOpen}
      onOpenChange={() => onToggle(step.id)}
    >
      <div
        role="treeitem"
        aria-selected={false}
        aria-expanded={isOpen}
        aria-label={`${step.title}, ${STATUS_LABEL[effectiveStatus]}`}
      >
        <TraceCollapsibleTrigger>{lineContent}</TraceCollapsibleTrigger>
      </div>
      <TraceCollapsibleContent keepMounted>
        {hasDetailPanel && <StepDetailPanel step={step} />}
        {hasChildSteps && (
          <Trace role="group">
            {step.children!.map((child) => (
              <StepRow key={child.id} step={child} />
            ))}
          </Trace>
        )}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function AgentTraceSkeleton({ className }: { className?: string }) {
  const rows = [
    { indent: 0, w: 220 },
    { indent: 1, w: 180 },
    { indent: 2, w: 160 },
    { indent: 2, w: 150 },
    { indent: 2, w: 140 },
    { indent: 1, w: 170 },
  ]
  return (
    <div
      className={cn("flex flex-col gap-2.5 p-1", className)}
      aria-hidden="true"
    >
      {rows.map((row, i) => (
        <div
          key={i}
          className="flex items-center gap-2"
          style={{ paddingLeft: `${row.indent * 16 + 4}px` }}
        >
          <Skeleton className="size-4 shrink-0 rounded-sm" />
          <Skeleton className="h-3 rounded" style={{ width: `${row.w}px` }} />
          <Skeleton className="ml-auto h-2.5 w-14 rounded" />
        </div>
      ))}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function AgentTrace({
  steps,
  defaultExpanded = false,
  replay = false,
  onStepChange,
  loading = false,
  formatCost = defaultFormatCost,
  className,
}: AgentTraceProps) {
  const flatSteps = React.useMemo(() => flattenSteps(steps), [steps])

  const [openIds, setOpenIds] = React.useState<Set<string>>(() =>
    defaultExpanded ? collectExpandableIds(steps) : new Set(),
  )

  const [cursor, setCursor] = React.useState(0)
  const [playing, setPlaying] = React.useState(false)

  const prefersReducedMotion = React.useMemo(() => {
    if (typeof window === "undefined") return false
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
  }, [])

  // Auto-advance in play mode (setPlaying is inside setTimeout, not synchronously in the effect)
  React.useEffect(() => {
    if (!playing || !replay || prefersReducedMotion) return
    if (cursor >= flatSteps.length - 1) return
    const id = setTimeout(() => {
      const next = cursor + 1
      setCursor(next)
      const item = flatSteps[next]
      if (item) onStepChange?.(item.step)
      if (next >= flatSteps.length - 1) setPlaying(false)
    }, 800)
    return () => clearTimeout(id)
  }, [playing, cursor, replay, prefersReducedMotion, flatSteps, onStepChange])

  // Derived: in replay mode compute which IDs are open (ancestors of cursor step)
  const replayOpenIds = React.useMemo((): Set<string> => {
    if (!replay || flatSteps.length === 0) return new Set()
    const idx = Math.min(cursor, flatSteps.length - 1)
    const item = flatSteps[idx]
    if (!item) return new Set()
    return new Set([
      ...item.ancestorIds,
      ...((item.step.children?.length ?? 0) > 0 ? [item.step.id] : []),
    ])
  }, [replay, cursor, flatSteps])

  // In replay mode openIds follow the cursor; in normal mode they are user-managed
  const effectiveOpenIds = replay ? replayOpenIds : openIds

  // Replay status overrides
  const replayOverrides = React.useMemo((): Map<string, StepStatus> => {
    if (!replay) return new Map()
    const map = new Map<string, StepStatus>()
    flatSteps.forEach(({ step }, i) => {
      if (i === cursor) map.set(step.id, "running")
      else if (i > cursor) map.set(step.id, "pending")
    })
    return map
  }, [replay, flatSteps, cursor])

  const toggleOpen = React.useCallback(
    (id: string) => {
      if (replay) return
      setOpenIds((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      })
    },
    [replay],
  )

  const goTo = React.useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(flatSteps.length - 1, idx))
      setCursor(clamped)
      const item = flatSteps[clamped]
      if (item) onStepChange?.(item.step)
    },
    [flatSteps, onStepChange],
  )

  const onKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (!replay) return
      if (e.key === "ArrowLeft") {
        e.preventDefault()
        goTo(cursor - 1)
      } else if (e.key === "ArrowRight") {
        e.preventDefault()
        goTo(cursor + 1)
      }
    },
    [replay, cursor, goTo],
  )

  if (loading) return <AgentTraceSkeleton className={className} />

  if (steps.length === 0) {
    return (
      <div
        className={cn(
          "flex min-h-24 items-center justify-center rounded-lg border border-dashed border-border/60",
          className,
        )}
      >
        <p className="text-sm text-muted-foreground">No steps recorded.</p>
      </div>
    )
  }

  return (
    <AgentTraceCtx.Provider
      value={{ formatCostFn: formatCost, openIds: effectiveOpenIds, onToggle: toggleOpen, replayOverrides }}
    >
      <div
        className={cn("flex flex-col gap-3", className)}
        onKeyDown={onKeyDown}
      >
        {replay && (
          <div
            className="flex items-center gap-1 border-b border-border/40 pb-2"
            role="toolbar"
            aria-label="Replay controls"
          >
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => goTo(cursor - 1)}
              aria-label="Previous step"
              disabled={cursor === 0}
            >
              <SkipBackIcon />
            </Button>
            {!prefersReducedMotion && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "Pause replay" : "Play replay"}
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => goTo(cursor + 1)}
              aria-label="Next step"
              disabled={cursor >= flatSteps.length - 1}
            >
              <SkipForwardIcon />
            </Button>
            <span
              aria-live="polite"
              className="ml-2 font-mono text-[11px] text-muted-foreground tabular-nums"
            >
              {cursor + 1} / {flatSteps.length}
            </span>
          </div>
        )}

        <Trace role="tree" aria-label="Agent run trace">
          {steps.map((step) => (
            <StepRow key={step.id} step={step} />
          ))}
        </Trace>
      </div>
    </AgentTraceCtx.Provider>
  )
}
