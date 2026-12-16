"use client"

import * as React from "react"
import { diffLines, diffWords } from "diff"
import { ArrowBendRightDownIcon, CaretDownIcon, ColumnsIcon, ListIcon, MinusIcon, PlusIcon } from "@phosphor-icons/react"
import { useVirtualizer } from "@tanstack/react-virtual"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

// ─── Utility ─────────────────────────────────────────────────────────────────

function sortedJson(val: unknown): string {
  return JSON.stringify(
    val,
    (_, v) => {
      if (v && typeof v === "object" && !Array.isArray(v)) {
        return Object.fromEntries(
          Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))
        )
      }
      return v
    },
    2
  )
}

function splitLines(str: string): string[] {
  const parts = str.split("\n")
  if (parts.length > 0 && parts[parts.length - 1] === "") parts.pop()
  return parts
}

/** Infers an approximate JSONPath for each line by tracking key names at each indent level. */
function inferPaths(contentLines: string[]): string[] {
  const paths: string[] = []
  const stack: string[] = []
  for (const line of contentLines) {
    const stripped = line.trimStart()
    const indent = Math.max(0, Math.floor((line.length - stripped.length) / 2))
    if (stripped.startsWith("}") || stripped.startsWith("]")) {
      stack.length = Math.max(0, indent)
    } else {
      const m = stripped.match(/^"([^"]+)"\s*:/)
      if (m) {
        stack.length = indent + 1
        stack[indent] = m[1]
      }
    }
    paths.push(stack.length > 0 ? "$." + stack.filter(Boolean).join(".") : "$")
  }
  return paths
}

// ─── Diff types ───────────────────────────────────────────────────────────────

type RowKind = "added" | "removed" | "changed" | "unchanged"

interface DiffRow {
  kind: RowKind
  origLine: number | null
  modLine: number | null
  origContent: string
  modContent: string
  hunkId: number
  path: string
}

type WordPart = { value: string; added?: boolean; removed?: boolean }

// ─── Diff computation ─────────────────────────────────────────────────────────

function computeDiff(original: unknown, modified: unknown): DiffRow[] {
  const changes = diffLines(sortedJson(original), sortedJson(modified))
  const rows: DiffRow[] = []
  let origLine = 1, modLine = 1, hunkId = 0, inHunk = false

  for (let i = 0; i < changes.length; i++) {
    const ch = changes[i]!
    if (!ch.added && !ch.removed) {
      if (inHunk) { hunkId++; inHunk = false }
      for (const line of splitLines(ch.value)) {
        rows.push({ kind: "unchanged", origLine: origLine++, modLine: modLine++, origContent: line, modContent: line, hunkId: -1, path: "" })
      }
    } else if (ch.removed) {
      inHunk = true
      const removed = splitLines(ch.value)
      if (i + 1 < changes.length && changes[i + 1]!.added) {
        const added = splitLines(changes[i + 1]!.value)
        const pairs = Math.min(removed.length, added.length)
        for (let j = 0; j < pairs; j++) rows.push({ kind: "changed", origLine: origLine++, modLine: modLine++, origContent: removed[j]!, modContent: added[j]!, hunkId, path: "" })
        for (let j = pairs; j < removed.length; j++) rows.push({ kind: "removed", origLine: origLine++, modLine: null, origContent: removed[j]!, modContent: "", hunkId, path: "" })
        for (let j = pairs; j < added.length; j++) rows.push({ kind: "added", origLine: null, modLine: modLine++, origContent: "", modContent: added[j]!, hunkId, path: "" })
        i++
      } else {
        for (const line of removed) rows.push({ kind: "removed", origLine: origLine++, modLine: null, origContent: line, modContent: "", hunkId, path: "" })
      }
    } else {
      inHunk = true
      for (const line of splitLines(ch.value)) rows.push({ kind: "added", origLine: null, modLine: modLine++, origContent: "", modContent: line, hunkId, path: "" })
    }
  }

  const paths = inferPaths(rows.map((r) => (r.kind === "added" ? r.modContent : r.origContent)))
  rows.forEach((r, idx) => { r.path = paths[idx] ?? "$" })
  return rows
}

function computeSummary(rows: DiffRow[]) {
  let added = 0, removed = 0, changed = 0
  for (const r of rows) {
    if (r.kind === "added") added++
    else if (r.kind === "removed") removed++
    else if (r.kind === "changed") changed++
  }
  return { added, removed, changed }
}

// ─── Render row types ─────────────────────────────────────────────────────────

type SplitSide = "added" | "removed" | "changed" | "unchanged" | "empty"

interface SplitRow {
  rtype: "split"
  id: string
  leftContent: string
  leftNum: number | null
  leftKind: SplitSide
  rightContent: string
  rightNum: number | null
  rightKind: SplitSide
  hunkId: number
  path: string
  wordDiff?: WordPart[]
}

interface CollapsedRow {
  rtype: "collapsed"
  id: string
  count: number
  sectionId: number
}

interface UnifiedRow {
  rtype: "line"
  id: string
  content: string
  lineNum: number | null
  kind: "added" | "removed" | "unchanged"
  hunkId: number
  path: string
}

type SplitRenderRow = SplitRow | CollapsedRow
type UnifiedRenderRow = UnifiedRow | CollapsedRow

// ─── Collapse helpers ─────────────────────────────────────────────────────────

const CONTEXT = 3

function nearChangeSet(rows: DiffRow[]): Set<number> {
  const near = new Set<number>()
  for (let i = 0; i < rows.length; i++) {
    if (rows[i]!.kind !== "unchanged") {
      for (let j = Math.max(0, i - CONTEXT); j <= Math.min(rows.length - 1, i + CONTEXT); j++) near.add(j)
    }
  }
  return near
}

function buildSplitRows(rows: DiffRow[], expanded: Set<number>, allExpanded: boolean): SplitRenderRow[] {
  const near = nearChangeSet(rows)
  const result: SplitRenderRow[] = []
  let i = 0
  while (i < rows.length) {
    const r = rows[i]!
    if (r.kind === "unchanged" && !near.has(i)) {
      const start = i
      while (i < rows.length && rows[i]!.kind === "unchanged" && !near.has(i)) i++
      const count = i - start
      if (allExpanded || expanded.has(start)) {
        for (let k = start; k < start + count; k++) {
          const rr = rows[k]!
          result.push({ rtype: "split", id: `u-${k}`, leftContent: rr.origContent, leftNum: rr.origLine, leftKind: "unchanged", rightContent: rr.modContent, rightNum: rr.modLine, rightKind: "unchanged", hunkId: -1, path: rr.path })
        }
      } else {
        result.push({ rtype: "collapsed", id: `col-${start}`, count, sectionId: start })
      }
    } else {
      if (r.kind === "unchanged") {
        result.push({ rtype: "split", id: `u-${i}`, leftContent: r.origContent, leftNum: r.origLine, leftKind: "unchanged", rightContent: r.modContent, rightNum: r.modLine, rightKind: "unchanged", hunkId: -1, path: r.path })
      } else if (r.kind === "added") {
        result.push({ rtype: "split", id: `a-${i}`, leftContent: "", leftNum: null, leftKind: "empty", rightContent: r.modContent, rightNum: r.modLine, rightKind: "added", hunkId: r.hunkId, path: r.path })
      } else if (r.kind === "removed") {
        result.push({ rtype: "split", id: `r-${i}`, leftContent: r.origContent, leftNum: r.origLine, leftKind: "removed", rightContent: "", rightNum: null, rightKind: "empty", hunkId: r.hunkId, path: r.path })
      } else {
        result.push({
          rtype: "split",
          id: `c-${i}`,
          leftContent: r.origContent,
          leftNum: r.origLine,
          leftKind: "changed",
          rightContent: r.modContent,
          rightNum: r.modLine,
          rightKind: "changed",
          hunkId: r.hunkId,
          path: r.path,
          wordDiff: diffWords(r.origContent, r.modContent),
        })
      }
      i++
    }
  }
  return result
}

function buildUnifiedRows(rows: DiffRow[], expanded: Set<number>, allExpanded: boolean): UnifiedRenderRow[] {
  const near = nearChangeSet(rows)
  const result: UnifiedRenderRow[] = []
  let i = 0
  while (i < rows.length) {
    const r = rows[i]!
    if (r.kind === "unchanged" && !near.has(i)) {
      const start = i
      while (i < rows.length && rows[i]!.kind === "unchanged" && !near.has(i)) i++
      const count = i - start
      if (allExpanded || expanded.has(start)) {
        for (let k = start; k < start + count; k++) {
          const rr = rows[k]!
          result.push({ rtype: "line", id: `u-${k}`, content: rr.origContent, lineNum: rr.origLine, kind: "unchanged", hunkId: -1, path: rr.path })
        }
      } else {
        result.push({ rtype: "collapsed", id: `col-${start}`, count, sectionId: start })
      }
    } else {
      if (r.kind === "unchanged") {
        result.push({ rtype: "line", id: `u-${i}`, content: r.origContent, lineNum: r.origLine, kind: "unchanged", hunkId: -1, path: r.path })
      } else if (r.kind === "added") {
        result.push({ rtype: "line", id: `a-${i}`, content: r.modContent, lineNum: r.modLine, kind: "added", hunkId: r.hunkId, path: r.path })
      } else if (r.kind === "removed") {
        result.push({ rtype: "line", id: `r-${i}`, content: r.origContent, lineNum: r.origLine, kind: "removed", hunkId: r.hunkId, path: r.path })
      } else {
        // changed: one removed row then one added row
        result.push({ rtype: "line", id: `cr-${i}`, content: r.origContent, lineNum: r.origLine, kind: "removed", hunkId: r.hunkId, path: r.path })
        result.push({ rtype: "line", id: `ca-${i}`, content: r.modContent, lineNum: r.modLine, kind: "added", hunkId: r.hunkId, path: r.path })
      }
      i++
    }
  }
  return result
}

// ─── Word diff rendering ──────────────────────────────────────────────────────

function renderWordDiff(diffs: WordPart[], side: "left" | "right"): React.ReactNode {
  return diffs
    .filter((part) => side === "left" ? !part.added : !part.removed)
    .map((part, i) => {
      if (part.removed && side === "left") {
        return <mark key={i} className="rounded-sm bg-error/25 not-italic text-inherit">{part.value}</mark>
      }
      if (part.added && side === "right") {
        return <mark key={i} className="rounded-sm bg-success/25 not-italic text-inherit">{part.value}</mark>
      }
      return <React.Fragment key={i}>{part.value}</React.Fragment>
    })
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface DatasetDiffProps {
  /** Original (left/before) JSON value. */
  original: unknown
  /** Modified (right/after) JSON value. */
  modified: unknown
  /** Split shows two columns side by side; unified shows one column. Default "split". */
  mode?: "split" | "unified"
  /** Show all lines including unchanged context. Default false. */
  expandedByDefault?: boolean
  /** Color additions, removals and changes. Default true. */
  highlightChanges?: boolean
  /** Max height of the scroll area. Default "520px". */
  maxHeight?: string | number
  /** Virtualize when line count exceeds this. Set true to always virtualize. Default 1000. */
  virtualize?: boolean | number
  /** Called when a changed line is clicked with its inferred JSON path. */
  onPathSelect?: (path: string) => void
  /** Label for the left (original) column in split view. Default "Original". */
  leftLabel?: string
  /** Label for the right (modified) column in split view. Default "Modified". */
  rightLabel?: string
  /** Show a loading skeleton instead of content. Default false. */
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function DatasetDiffSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="dataset-diff-skeleton"
      className={cn("flex flex-col overflow-hidden rounded-lg border bg-card", className)}
    >
      <span className="sr-only">Loading diff viewer...</span>
      {/* Toolbar */}
      <div className="flex items-center gap-1.5 border-b border-border/60 px-2 py-1.5">
        <Skeleton className="h-5 w-20 rounded-sm" />
        <Skeleton className="h-5 w-24 rounded-sm" />
        <div className="ml-auto flex gap-1">
          <Skeleton className="size-7 rounded-md" />
          <Skeleton className="size-7 rounded-md" />
          <Skeleton className="size-7 rounded-md" />
        </div>
      </div>
      {/* Column labels */}
      <div className="grid grid-cols-2 divide-x border-b border-border/60 bg-muted/20">
        <div className="px-10 py-1"><Skeleton className="h-3 w-16 rounded-sm" /></div>
        <div className="px-10 py-1"><Skeleton className="h-3 w-16 rounded-sm" /></div>
      </div>
      {/* Diff rows */}
      {[90, 60, 140, 70, 110, 55, 95, 80, 65, 120].map((w, i) => (
        <div key={i} className="grid grid-cols-2 divide-x">
          <div className={cn("flex h-[22px] items-center gap-2 px-2", i === 2 && "bg-error/10", i === 5 && "bg-success/10")}>
            <Skeleton className="w-6 h-3 shrink-0 rounded-sm opacity-50" />
            <Skeleton className="h-3 rounded-sm" style={{ width: w }} />
          </div>
          <div className={cn("flex h-[22px] items-center gap-2 px-2", i === 2 && "bg-success/10", i === 5 && "bg-success/10")}>
            <Skeleton className="w-6 h-3 shrink-0 rounded-sm opacity-50" />
            <Skeleton className="h-3 rounded-sm" style={{ width: Math.round(w * 0.9) }} />
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

const ROW_H = 22

export function DatasetDiff({
  original,
  modified,
  mode: initialMode = "split",
  expandedByDefault = false,
  highlightChanges = true,
  maxHeight = "520px",
  virtualize = 1000,
  onPathSelect,
  leftLabel = "Original",
  rightLabel = "Modified",
  loading = false,
  className,
}: DatasetDiffProps) {
  const [mode, setMode] = React.useState<"split" | "unified">(initialMode)
  const [expandedSections, setExpandedSections] = React.useState<Set<number>>(new Set())
  const [wrapLines, setWrapLines] = React.useState(false)

  const rows = React.useMemo(() => computeDiff(original, modified), [original, modified])
  const summary = React.useMemo(() => computeSummary(rows), [rows])
  const hasChanges = summary.added + summary.removed + summary.changed > 0

  const hunkIds = React.useMemo(() => {
    const seen = new Set<number>(), ids: number[] = []
    for (const r of rows) {
      if (r.kind !== "unchanged" && !seen.has(r.hunkId)) { seen.add(r.hunkId); ids.push(r.hunkId) }
    }
    return ids
  }, [rows])

  const [currentHunk, setCurrentHunk] = React.useState(0)

  const splitRows = React.useMemo(() => buildSplitRows(rows, expandedSections, expandedByDefault), [rows, expandedSections, expandedByDefault])
  const unifiedRows = React.useMemo(() => buildUnifiedRows(rows, expandedSections, expandedByDefault), [rows, expandedSections, expandedByDefault])
  const renderList = mode === "split" ? splitRows : unifiedRows

  const shouldVirtualize = !wrapLines && (virtualize === true || (typeof virtualize === "number" && renderList.length > virtualize))
  const scrollRef = React.useRef<HTMLDivElement>(null)

  const virtualizer = useVirtualizer({
    count: renderList.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_H,
    overscan: 12,
    enabled: shouldVirtualize,
  })

  const expandSection = (id: number) =>
    setExpandedSections((prev) => { const n = new Set(prev); n.add(id); return n })

  const goToHunk = React.useCallback(
    (idx: number) => {
      setCurrentHunk(idx)
      const hId = hunkIds[idx]
      if (hId == null) return
      const rowIdx = renderList.findIndex((r) => r.rtype !== "collapsed" && "hunkId" in r && (r as SplitRow | UnifiedRow).hunkId === hId)
      if (rowIdx < 0) return
      if (shouldVirtualize) {
        virtualizer.scrollToIndex(rowIdx, { align: "start" })
      } else {
        requestAnimationFrame(() => {
          scrollRef.current?.querySelector<HTMLElement>(`[data-hunk="${hId}"]`)?.scrollIntoView({ block: "nearest" })
        })
      }
    },
    [hunkIds, renderList, shouldVirtualize, virtualizer]
  )

  if (loading) {
    return <DatasetDiffSkeleton className={className} />
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!hasChanges) return
    if (e.key === "j" || e.key === "ArrowDown") { e.preventDefault(); goToHunk(Math.min(hunkIds.length - 1, currentHunk + 1)) }
    if (e.key === "k" || e.key === "ArrowUp") { e.preventDefault(); goToHunk(Math.max(0, currentHunk - 1)) }
  }

  // ─── Row renderers ──────────────────────────────────────────────────────────

  const renderCollapsed = (row: CollapsedRow, style?: React.CSSProperties) => (
    <button
      key={row.id}
      type="button"
      onClick={() => expandSection(row.sectionId)}
      style={style}
      aria-label={`Expand ${row.count} unchanged ${row.count === 1 ? "line" : "lines"}`}
      className="flex w-full items-center gap-2 border-y border-border/40 px-2 py-0.5 font-mono text-[11px] text-faint transition-[color,background-color] hover:bg-muted/30 hover:text-muted-foreground"
    >
      <span className="select-none text-brand/40" aria-hidden>@@</span>
      {row.count} unchanged {row.count === 1 ? "line" : "lines"}
    </button>
  )

  const renderSplitRow = (row: SplitRenderRow, style?: React.CSSProperties): React.ReactNode => {
    if (row.rtype === "collapsed") return renderCollapsed(row, style)

    const leftHighlight = highlightChanges && (row.leftKind === "removed" || row.leftKind === "changed")
    const rightHighlight = highlightChanges && (row.rightKind === "added" || row.rightKind === "changed")

    const leftBg = !highlightChanges
      ? row.leftKind === "empty" ? "bg-muted/15" : ""
      : row.leftKind === "removed" || row.leftKind === "changed"
        ? "bg-error/10"
        : row.leftKind === "empty" ? "bg-muted/15" : ""

    const rightBg = !highlightChanges
      ? row.rightKind === "empty" ? "bg-muted/15" : ""
      : row.rightKind === "added" || row.rightKind === "changed"
        ? "bg-success/10"
        : row.rightKind === "empty" ? "bg-muted/15" : ""

    const wd = row.wordDiff

    return (
      <div
        key={row.id}
        style={style}
        data-hunk={row.hunkId >= 0 ? row.hunkId : undefined}
        className="grid cursor-default grid-cols-2 divide-x font-mono text-[12px] leading-none"
        onClick={() => row.hunkId >= 0 && onPathSelect?.(row.path)}
      >
        {/* Left: original */}
        <div
          className={cn(
            "flex items-center overflow-hidden",
            wrapLines ? "min-h-[22px] flex-wrap py-0.5" : "h-[22px]",
            leftBg,
            leftHighlight && "border-l-2 border-l-error"
          )}
        >
          <span className="w-8 shrink-0 select-none pr-1.5 text-right text-[10px] text-faint tabular-nums">{row.leftNum ?? ""}</span>
          <span className="w-4 shrink-0 select-none inline-flex justify-center">
            {row.leftKind === "removed" && <span className="text-[11px] font-semibold leading-none text-error" aria-label="removed">-</span>}
            {row.leftKind === "changed" && <span className="text-[11px] font-semibold leading-none text-error" aria-label="changed">~</span>}
          </span>
          {row.leftKind !== "empty" && (
            <span className={cn("min-w-0 pr-2", wrapLines ? "whitespace-pre-wrap break-all" : "truncate")}>
              {wd && row.leftKind === "changed" ? renderWordDiff(wd, "left") : row.leftContent}
            </span>
          )}
        </div>
        {/* Right: modified */}
        <div
          className={cn(
            "flex items-center overflow-hidden",
            wrapLines ? "min-h-[22px] flex-wrap py-0.5" : "h-[22px]",
            rightBg,
            rightHighlight && "border-l-2 border-l-success"
          )}
        >
          <span className="w-8 shrink-0 select-none pr-1.5 text-right text-[10px] text-faint tabular-nums">{row.rightNum ?? ""}</span>
          <span className="w-4 shrink-0 select-none inline-flex justify-center">
            {row.rightKind === "added" && <span className="text-[11px] font-semibold leading-none text-success" aria-label="added">+</span>}
            {row.rightKind === "changed" && <span className="text-[11px] font-semibold leading-none text-success" aria-label="changed to">~</span>}
          </span>
          {row.rightKind !== "empty" && (
            <span className={cn("min-w-0 pr-2", wrapLines ? "whitespace-pre-wrap break-all" : "truncate")}>
              {wd && row.rightKind === "changed" ? renderWordDiff(wd, "right") : row.rightContent}
            </span>
          )}
        </div>
      </div>
    )
  }

  const renderUnifiedRow = (row: UnifiedRenderRow, style?: React.CSSProperties): React.ReactNode => {
    if (row.rtype === "collapsed") return renderCollapsed(row, style)
    const bg = highlightChanges
      ? row.kind === "added" ? "bg-success/10" : row.kind === "removed" ? "bg-error/10" : ""
      : ""
    const rail = highlightChanges
      ? row.kind === "added" ? "border-l-2 border-l-success" : row.kind === "removed" ? "border-l-2 border-l-error" : ""
      : ""
    return (
      <div
        key={row.id}
        style={style}
        data-hunk={row.hunkId >= 0 ? row.hunkId : undefined}
        className={cn(
          "flex items-center overflow-hidden font-mono text-[12px] leading-none",
          wrapLines ? "min-h-[22px] flex-wrap py-0.5" : "h-[22px]",
          bg,
          rail
        )}
        onClick={() => row.hunkId >= 0 && onPathSelect?.(row.path)}
      >
        <span className="w-8 shrink-0 select-none pr-1.5 text-right text-[10px] text-faint tabular-nums">{row.lineNum ?? ""}</span>
        <span className="w-4 shrink-0 select-none inline-flex justify-center">
          {row.kind === "added" && <span className="text-[11px] font-semibold leading-none text-success" aria-label="added">+</span>}
          {row.kind === "removed" && <span className="text-[11px] font-semibold leading-none text-error" aria-label="removed">-</span>}
        </span>
        <span className={cn("min-w-0 pr-2", wrapLines ? "whitespace-pre-wrap break-all" : "truncate")}>{row.content}</span>
      </div>
    )
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div data-slot="dataset-diff" className={cn("flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground", className)}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 px-2 py-1.5">
        <span aria-live="polite" className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {summary.added > 0 && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-success/10 px-1.5 py-0.5 font-mono text-success tabular-nums">
              <PlusIcon className="size-2.5" weight="bold" aria-hidden />{summary.added} added
            </span>
          )}
          {summary.removed > 0 && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-error/10 px-1.5 py-0.5 font-mono text-error tabular-nums">
              <MinusIcon className="size-2.5" weight="bold" aria-hidden />{summary.removed} removed
            </span>
          )}
          {summary.changed > 0 && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-warning/10 px-1.5 py-0.5 font-mono text-warning tabular-nums">
              ~ {summary.changed} changed
            </span>
          )}
          {!hasChanges && <span className="px-1 text-muted-foreground">No differences</span>}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Toggle line wrap"
            title="Toggle line wrap"
            aria-pressed={wrapLines}
            onClick={() => setWrapLines((w) => !w)}
            className={cn(wrapLines && "bg-muted text-foreground")}
          >
            <ArrowBendRightDownIcon className="size-3.5" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Split view" aria-pressed={mode === "split"} onClick={() => setMode("split")} className={cn(mode === "split" && "bg-muted")}>
            <ColumnsIcon className="size-3.5" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Unified view" aria-pressed={mode === "unified"} onClick={() => setMode("unified")} className={cn(mode === "unified" && "bg-muted")}>
            <ListIcon className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Column labels for split mode */}
      {mode === "split" && (
        <div className="grid grid-cols-2 divide-x border-b border-border/60 bg-muted/20 font-mono text-[11px] text-muted-foreground">
          <div className="px-10 py-1">{leftLabel}</div>
          <div className="px-10 py-1">{rightLabel}</div>
        </div>
      )}

      {/* Diff body */}
      <div
        ref={scrollRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-label="Diff viewer. Use j or k to navigate between change hunks."
        className="overflow-auto outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand/40"
        style={{ maxHeight }}
      >
        {shouldVirtualize ? (
          <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
            {virtualizer.getVirtualItems().map((item) => {
              const row = renderList[item.index]!
              const style: React.CSSProperties = { position: "absolute", top: 0, left: 0, right: 0, transform: `translateY(${item.start}px)` }
              return mode === "split"
                ? renderSplitRow(row as SplitRenderRow, style)
                : renderUnifiedRow(row as UnifiedRenderRow, style)
            })}
          </div>
        ) : mode === "split" ? (
          splitRows.map((row) => renderSplitRow(row))
        ) : (
          unifiedRows.map((row) => renderUnifiedRow(row))
        )}
      </div>

      {/* Footer */}
      {hasChanges && (
        <div className="flex items-center justify-between border-t border-border/60 px-3 py-1.5 text-[11px] text-muted-foreground">
          <span className="tabular-nums">Hunk {Math.min(currentHunk + 1, hunkIds.length)} of {hunkIds.length}</span>
          <span className="hidden text-faint sm:block">j / k to navigate</span>
        </div>
      )}
    </div>
  )
}
