"use client"

import * as React from "react"
import { useVirtualizer } from "@tanstack/react-virtual"
import { ArrowsInLineVerticalIcon, CaretRightIcon, CaretUpDownIcon, CheckIcon, CopyIcon, LinkIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"

type JsonType = "object" | "array" | "string" | "number" | "boolean" | "null"

interface Row {
  path: string
  parent: string | null
  label: string | number | null
  value: unknown
  type: JsonType
  depth: number
  size: number
}

export interface JsonViewerProps {
  /** The JSON value to display. */
  data: unknown
  /** true expands everything, a number expands to that depth. Default 1. */
  defaultExpanded?: boolean | number
  /** Show the search input. Default true. */
  searchable?: boolean
  /** Show copy path and copy value actions. Default true. */
  copyable?: boolean
  /** Max height of the scroll area. Default "600px". */
  maxHeight?: string | number
  /** Virtualize when visible rows exceed this count. true = always, false = never. Default 5000. */
  virtualize?: boolean | number
  /** Called when a node is clicked or focused with the keyboard. */
  onSelect?: (path: string, value: unknown) => void
  /** JSONPaths to visually highlight. */
  highlightPaths?: string[]
  /** Label for the tree, announced to screen readers. */
  label?: string
  /** Show a loading skeleton instead of content. Default false. */
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function JsonViewerSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="json-viewer-skeleton"
      className={cn("flex flex-col overflow-hidden rounded-lg border bg-card", className)}
    >
      <span className="sr-only">Loading JSON viewer...</span>
      {/* Toolbar */}
      <div className="flex h-10 shrink-0 items-center gap-1.5 border-b border-border/60 px-2">
        <Skeleton className="h-7 flex-1 rounded-md" />
        <Skeleton className="size-7 rounded-md" />
        <Skeleton className="size-7 rounded-md" />
      </div>
      {/* Tree rows */}
      <div className="flex flex-col gap-0 p-1.5">
        {[80, 60, 120, 48, 96, 72, 56, 110, 64, 88].map((w, i) => (
          <div key={i} className="flex h-[26px] items-center gap-2 px-1" style={{ paddingLeft: 8 + (i % 3) * 16 }}>
            <Skeleton className="size-3.5 shrink-0 rounded-sm" />
            <Skeleton className="h-3 rounded-sm" style={{ width: w }} />
          </div>
        ))}
      </div>
      {/* Status bar */}
      <div className="flex h-8 shrink-0 items-center gap-2 border-t border-border/60 px-3">
        <Skeleton className="h-3 w-24 rounded-sm" />
        <Skeleton className="ml-auto h-3 w-16 rounded-sm" />
      </div>
    </div>
  )
}

const ROW_HEIGHT = 26

function typeOf(v: unknown): JsonType {
  if (v === null) return "null"
  if (Array.isArray(v)) return "array"
  const t = typeof v
  if (t === "object") return "object"
  if (t === "number" || t === "bigint") return "number"
  if (t === "boolean") return "boolean"
  return "string"
}

const IDENT = /^[A-Za-z_$][\w$]*$/

/** Builds a JSONPath segment such as .name, [0] or ["odd key"]. */
export function childPath(parent: string, key: string | number) {
  if (typeof key === "number") return `${parent}[${key}]`
  return IDENT.test(key) ? `${parent}.${key}` : `${parent}[${JSON.stringify(key)}]`
}

function entries(value: unknown): [string | number, unknown][] {
  if (Array.isArray(value)) return value.map((v, i) => [i, v])
  if (value && typeof value === "object") return Object.entries(value as Record<string, unknown>)
  return []
}

function collectPaths(data: unknown, maxDepth: number) {
  const out = new Set<string>()
  const walk = (v: unknown, path: string, depth: number) => {
    const t = typeOf(v)
    if ((t === "object" || t === "array") && depth < maxDepth) {
      out.add(path)
      for (const [k, c] of entries(v)) walk(c, childPath(path, k), depth + 1)
    }
  }
  walk(data, "$", 0)
  return out
}

function primitiveText(v: unknown, t: JsonType) {
  if (t === "string") return JSON.stringify(v)
  if (t === "null") return "null"
  return String(v)
}

/** Finds nodes whose key or primitive value contains the query, plus all their ancestors. */
function searchTree(data: unknown, query: string) {
  const matches = new Set<string>()
  const ancestors = new Set<string>()
  if (!query) return { matches, ancestors }
  const q = query.toLowerCase()
  const walk = (v: unknown, path: string, label: string | number | null, chain: string[]) => {
    const t = typeOf(v)
    const keyHit = label !== null && String(label).toLowerCase().includes(q)
    const valueHit = t !== "object" && t !== "array" && primitiveText(v, t).toLowerCase().includes(q)
    if (keyHit || valueHit) {
      matches.add(path)
      for (const a of chain) ancestors.add(a)
    }
    if (t === "object" || t === "array") {
      const next = [...chain, path]
      for (const [k, c] of entries(v)) walk(c, childPath(path, k), k, next)
    }
  }
  walk(data, "$", null, [])
  return { matches, ancestors }
}

function flatten(data: unknown, isOpen: (path: string) => boolean) {
  const rows: Row[] = []
  const walk = (v: unknown, path: string, parent: string | null, label: string | number | null, depth: number) => {
    const t = typeOf(v)
    const kids = t === "object" || t === "array" ? entries(v) : []
    rows.push({ path, parent, label, value: v, type: t, depth, size: kids.length })
    if (kids.length && isOpen(path)) {
      for (const [k, c] of kids) walk(c, childPath(path, k), path, k, depth + 1)
    }
  }
  walk(data, "$", null, null, 0)
  return rows
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function JsonViewer({
  data,
  defaultExpanded = 1,
  searchable = true,
  copyable = true,
  maxHeight = "600px",
  virtualize = 5000,
  onSelect,
  highlightPaths,
  label = "JSON document",
  loading = false,
  className,
}: JsonViewerProps) {
  const initial = React.useMemo(() => {
    const depth = defaultExpanded === true ? Infinity : defaultExpanded === false ? 0 : defaultExpanded
    return collectPaths(data, depth)
  }, [data, defaultExpanded])

  const [expanded, setExpanded] = React.useState<Set<string>>(initial)
  const [syncedData, setSyncedData] = React.useState(data)
  if (syncedData !== data) {
    setSyncedData(data)
    setExpanded(initial)
  }

  const [query, setQuery] = React.useState("")
  const deferredQuery = React.useDeferredValue(query.trim())
  const search = React.useMemo(() => searchTree(data, deferredQuery), [data, deferredQuery])

  const isOpen = React.useCallback(
    (path: string) => expanded.has(path) || search.ancestors.has(path),
    [expanded, search]
  )
  const rows = React.useMemo(() => flatten(data, isOpen), [data, isOpen])
  const highlighted = React.useMemo(() => new Set(highlightPaths ?? []), [highlightPaths])

  const [focused, setFocused] = React.useState("$")
  const [copied, setCopied] = React.useState<string | null>(null)
  const focusIndex = Math.max(0, rows.findIndex((r) => r.path === focused))

  const scrollRef = React.useRef<HTMLDivElement>(null)
  const shouldVirtualize = virtualize === true || (typeof virtualize === "number" && rows.length > virtualize)
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 16,
    enabled: shouldVirtualize,
  })

  const toggle = (path: string, open?: boolean) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      const shouldOpen = open ?? !isOpen(path)
      if (shouldOpen) next.add(path)
      else next.delete(path)
      return next
    })

  const focusRow = (index: number) => {
    const row = rows[Math.min(rows.length - 1, Math.max(0, index))]
    if (!row) return
    setFocused(row.path)
    onSelect?.(row.path, row.value)
    if (shouldVirtualize) virtualizer.scrollToIndex(rows.indexOf(row), { align: "auto" })
    requestAnimationFrame(() => {
      scrollRef.current?.querySelector<HTMLElement>(`[data-path="${CSS.escape(row.path)}"]`)?.focus()
    })
  }

  const flash = async (key: string, text: string) => {
    if (await copyText(text)) {
      setCopied(key)
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1200)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const row = rows[focusIndex]
    if (!row) return
    const container = row.type === "object" || row.type === "array"
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault()
        focusRow(focusIndex + 1)
        break
      case "ArrowUp":
        e.preventDefault()
        focusRow(focusIndex - 1)
        break
      case "ArrowRight":
        e.preventDefault()
        if (container && row.size && !isOpen(row.path)) toggle(row.path, true)
        else if (container && row.size) focusRow(focusIndex + 1)
        break
      case "ArrowLeft":
        e.preventDefault()
        if (container && isOpen(row.path) && row.size) toggle(row.path, false)
        else if (row.parent) focusRow(rows.findIndex((r) => r.path === row.parent))
        break
      case "Home":
        e.preventDefault()
        focusRow(0)
        break
      case "End":
        e.preventDefault()
        focusRow(rows.length - 1)
        break
      case "Enter":
      case " ":
        if (container && row.size) {
          e.preventDefault()
          toggle(row.path)
        }
        break
      case "c":
        if ((e.metaKey || e.ctrlKey) && copyable && !window.getSelection()?.toString()) {
          e.preventDefault()
          void flash(`value:${row.path}`, JSON.stringify(row.value, null, 2))
        }
        break
    }
  }

  const matchCount = search.matches.size

  if (loading) {
    return <JsonViewerSkeleton className={className} />
  }

  const renderRow = (row: Row, style?: React.CSSProperties) => {
    const container = row.type === "object" || row.type === "array"
    const open = container && isOpen(row.path)
    const isMatch = search.matches.has(row.path)
    const isFocused = row.path === rows[focusIndex]?.path
    return (
      <div
        key={row.path}
        role="treeitem"
        aria-level={row.depth + 1}
        aria-expanded={container && row.size ? open : undefined}
        aria-selected={isFocused}
        data-path={row.path}
        tabIndex={isFocused ? 0 : -1}
        style={{ ...style, paddingLeft: 8 + row.depth * 16 }}
        onClick={() => {
          setFocused(row.path)
          onSelect?.(row.path, row.value)
          if (container && row.size) toggle(row.path)
        }}
        className={cn(
          "group/row relative flex h-[26px] cursor-default items-center gap-1 rounded-md pr-2 font-mono text-[12.5px] leading-none outline-none whitespace-nowrap",
          "hover:bg-foreground/[0.03]",
          "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/60",
          highlighted.has(row.path) && "bg-brand-soft",
          isMatch && "bg-warning/10"
        )}
      >
        {/* Indent guide lines */}
        {row.depth > 0 && Array.from({ length: row.depth }, (_, d) => (
          <span
            key={d}
            aria-hidden
            className="pointer-events-none absolute top-0 bottom-0 w-px bg-border/30"
            style={{ left: 16 + d * 16 }}
          />
        ))}

        {/* Expand/collapse caret */}
        <span className="grid size-4 shrink-0 place-items-center text-muted-foreground">
          {container && row.size > 0 && (
            <CaretRightIcon
              className={cn("size-3.5 motion-safe:transition-transform motion-safe:duration-150", open && "rotate-90")}
              aria-hidden
            />
          )}
        </span>

        {/* Key label */}
        {row.label !== null && (
          <>
            <span className={cn(typeof row.label === "number" ? "text-faint" : "text-json-key")}>
              <Highlight text={String(row.label)} query={deferredQuery} />
            </span>
            <span className="text-muted-foreground">:</span>
          </>
        )}

        {/* Value or container preview */}
        {container ? (
          open ? (
            <span className="text-muted-foreground">{row.type === "array" ? "[" : "{"}</span>
          ) : (
            <span className="text-faint text-[11px]">
              {row.type === "array"
                ? `[ ${row.size} ${row.size === 1 ? "item" : "items"} ]`
                : `{ ${row.size} ${row.size === 1 ? "key" : "keys"} }`}
            </span>
          )
        ) : (
          <span
            className={cn(
              "truncate",
              row.type === "string" && "text-json-string",
              row.type === "number" && "text-json-number tabular-nums",
              row.type === "boolean" && "text-json-boolean",
              row.type === "null" && "italic text-faint"
            )}
          >
            <Highlight text={primitiveText(row.value, row.type)} query={deferredQuery} />
          </span>
        )}

        {/* Copy actions */}
        {copyable && (
          <span className="ml-auto flex shrink-0 items-center gap-0.5 pl-2 opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-visible/row:opacity-100">
            <RowAction
              label={`Copy path ${row.path}`}
              done={copied === `path:${row.path}`}
              onClick={() => flash(`path:${row.path}`, row.path)}
              icon={<LinkIcon className="size-3" />}
            />
            <RowAction
              label="Copy value"
              done={copied === `value:${row.path}`}
              onClick={() => flash(`value:${row.path}`, JSON.stringify(row.value, null, 2))}
              icon={<CopyIcon className="size-3" />}
            />
          </span>
        )}
      </div>
    )
  }

  return (
    <div data-slot="json-viewer" className={cn("flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground", className)}>
      {/* Toolbar */}
      {searchable && (
        <div className="flex h-10 shrink-0 items-center gap-1.5 border-b border-border/60 px-2">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search keys and values"
              aria-label="Search JSON"
              className="h-7 pl-7 pr-7 font-mono text-[12px]"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 grid size-5 place-items-center rounded text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-3" />
              </button>
            )}
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Expand all" title="Expand all" onClick={() => setExpanded(collectPaths(data, Infinity))}>
            <CaretUpDownIcon />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Collapse all" title="Collapse all" onClick={() => setExpanded(new Set())}>
            <ArrowsInLineVerticalIcon />
          </Button>
        </div>
      )}

      {/* Tree body */}
      <div
        ref={scrollRef}
        role="tree"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="overflow-auto p-1.5"
        style={{ maxHeight }}
      >
        {shouldVirtualize ? (
          <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
            {virtualizer.getVirtualItems().map((item) =>
              renderRow(rows[item.index], {
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                transform: `translateY(${item.start}px)`,
              })
            )}
          </div>
        ) : (
          rows.map((row) => renderRow(row))
        )}
      </div>

      {/* Status bar */}
      <div className="flex h-8 shrink-0 items-center gap-2 border-t border-border/60 px-3">
        <span
          aria-live="polite"
          className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground"
        >
          {deferredQuery
            ? `${matchCount} ${matchCount === 1 ? "match" : "matches"}`
            : focused}
        </span>
        {copyable && (
          <button
            type="button"
            aria-label="Copy selected path"
            title="Copy selected path"
            onClick={() => void flash(`path:${focused}`, focused)}
            className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground transition-[color,background-color] hover:bg-foreground/[0.06] hover:text-foreground"
          >
            {copied === `path:${focused}` ? (
              <CheckIcon className="size-3 text-success" />
            ) : (
              <CopyIcon className="size-3" />
            )}
          </button>
        )}
        <span className="shrink-0 font-mono text-[11px] text-faint tabular-nums">
          {rows.length} {rows.length === 1 ? "node" : "nodes"}
        </span>
      </div>
    </div>
  )
}

function RowAction({ label, icon, done, onClick }: { label: string; icon: React.ReactNode; done: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground"
    >
      {done ? <CheckIcon className="size-3 text-success" /> : icon}
    </button>
  )
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>
  const i = text.toLowerCase().indexOf(query.toLowerCase())
  if (i === -1) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-warning/30 text-inherit">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  )
}
