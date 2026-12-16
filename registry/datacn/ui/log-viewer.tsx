"use client"

import * as React from "react"
import { useVirtualizer } from "@tanstack/react-virtual"
import {
  ArrowDownIcon,
  CheckIcon,
  CopyIcon,
  MagnifyingGlassIcon,
  TextAlignJustifyIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type LogLevel = "debug" | "info" | "warn" | "error"

export interface LogLine {
  timestamp?: string
  level: LogLevel
  message: string
}

export interface LogViewerProps {
  /** Structured log lines OR raw strings (auto-parsed for level prefix). */
  lines: LogLine[] | string[]
  /** Filter to these levels. Default: all visible. */
  levelFilter?: LogLevel[]
  /** Enable search input. Default true. */
  searchable?: boolean
  /** Follow the latest line when new lines arrive. Default true. */
  follow?: boolean
  /** Max lines kept in memory before trimming oldest. Default no limit. */
  maxLines?: number
  /** Virtualize when line count exceeds this. Default 500. */
  virtualizeThreshold?: number
  /** Initial wrap setting. Default false. */
  defaultWrap?: boolean
  /** Show a loading skeleton instead of content. Default false. */
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function LogViewerSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="log-viewer-skeleton"
      className={cn("flex flex-col overflow-hidden rounded-lg border border-border/60 bg-card", className)}
    >
      <span className="sr-only">Loading log viewer...</span>
      {/* Toolbar */}
      <div className="flex h-10 shrink-0 items-center gap-1.5 border-b border-border/60 px-2">
        <Skeleton className="h-7 w-[160px] rounded-md" />
        <Skeleton className="h-7 flex-1 rounded-md" />
        <Skeleton className="ml-auto h-3 w-12 rounded-sm" />
        <Skeleton className="size-7 rounded-md" />
        <Skeleton className="size-7 rounded-md" />
        <Skeleton className="h-7 w-14 rounded-md" />
      </div>
      {/* Log rows */}
      <div className="flex flex-col py-1">
        {[200, 140, 260, 180, 120, 300, 160, 220, 95, 170].map((w, i) => (
          <div key={i} className="flex h-[22px] items-center gap-2 px-2">
            <Skeleton className="w-6 h-3 shrink-0 rounded-sm opacity-40" />
            <Skeleton className="h-3 w-20 shrink-0 rounded-sm opacity-40" />
            <Skeleton className="h-3 w-8 shrink-0 rounded-sm" />
            <Skeleton className="h-3 rounded-sm" style={{ width: w }} />
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// ANSI SGR color parsing (hand-written, no dependency)
// ---------------------------------------------------------------------------

interface Span { text: string; fg?: string; bg?: string; bold?: boolean; italic?: boolean }

const ANSI_FG: Record<number, string> = {
  30: "#6b7280", 31: "#ef4444", 32: "#22c55e", 33: "#eab308",
  34: "#3b82f6", 35: "#a855f7", 36: "#06b6d4", 37: "#f9fafb",
  90: "#4b5563", 91: "#f87171", 92: "#4ade80", 93: "#fde047",
  94: "#60a5fa", 95: "#c084fc", 96: "#22d3ee", 97: "#ffffff",
}
const ANSI_BG: Record<number, string> = {
  40: "#111827", 41: "#450a0a", 42: "#052e16", 43: "#422006",
  44: "#0c0a09", 45: "#2e1065", 46: "#083344", 47: "#1f2937",
}

function parseAnsi(raw: string): Span[] {
  const spans: Span[] = []
  const re = /\x1b\[([0-9;]*)m/g
  let cur: Omit<Span, "text"> = {}
  let last = 0

  let m: RegExpExecArray | null
  while ((m = re.exec(raw)) !== null) {
    if (m.index > last) spans.push({ ...cur, text: raw.slice(last, m.index) })
    last = m.index + m[0].length

    const codes = m[1] === "" ? [0] : m[1].split(";").map(Number)
    let i = 0
    while (i < codes.length) {
      const c = codes[i]
      if (c === 0) { cur = {} }
      else if (c === 1) cur.bold = true
      else if (c === 3) cur.italic = true
      else if (c === 22) cur.bold = false
      else if (c === 23) cur.italic = false
      else if (c === 39) delete cur.fg
      else if (c === 49) delete cur.bg
      else if (c === 38 && codes[i + 1] === 2) {
        cur.fg = `rgb(${codes[i+2]},${codes[i+3]},${codes[i+4]})`
        i += 4
      } else if (c === 48 && codes[i + 1] === 2) {
        cur.bg = `rgb(${codes[i+2]},${codes[i+3]},${codes[i+4]})`
        i += 4
      } else if (c >= 30 && c <= 37) cur.fg = ANSI_FG[c]
        else if (c >= 90 && c <= 97) cur.fg = ANSI_FG[c]
        else if (c >= 40 && c <= 47) cur.bg = ANSI_BG[c]
      i++
    }
  }
  if (last < raw.length) spans.push({ ...cur, text: raw.slice(last) })
  return spans.filter((s) => s.text)
}

function AnsiText({ raw }: { raw: string }) {
  if (!raw.includes("\x1b[")) return <>{raw}</>
  const spans = parseAnsi(raw)
  return (
    <>
      {spans.map((s, i) => (
        <span
          key={i}
          style={{
            color: s.fg,
            backgroundColor: s.bg,
            fontWeight: s.bold ? "bold" : undefined,
            fontStyle: s.italic ? "italic" : undefined,
          }}
        >
          {s.text}
        </span>
      ))}
    </>
  )
}

// ---------------------------------------------------------------------------
// Level prefix auto-detect for raw strings
// ---------------------------------------------------------------------------

const LEVEL_RE = /^\[?(debug|info|warn|warning|error)\]?[\s:]/i

function parseRawLine(raw: string): LogLine {
  const m = LEVEL_RE.exec(raw)
  if (!m) return { level: "info", message: raw }
  const level = m[1].toLowerCase().replace("warning", "warn") as LogLevel
  return { level, message: raw }
}

function normalizeLines(input: LogLine[] | string[]): LogLine[] {
  if (!input.length) return []
  if (typeof input[0] === "string") {
    return (input as string[]).map(parseRawLine)
  }
  return input as LogLine[]
}

// ---------------------------------------------------------------------------
// Level config
// ---------------------------------------------------------------------------

const LEVELS: LogLevel[] = ["debug", "info", "warn", "error"]

// Badge classes on each line, label colors on the filter toggle when active
const levelCfg: Record<LogLevel, {
  label: string
  badge: string
  activeLabelColor: string
  rowTint: string | null
  rail: string | null
}> = {
  debug: {
    label: "DBG",
    badge: "text-faint border-transparent bg-transparent",
    activeLabelColor: "text-muted-foreground",
    rowTint: null,
    rail: null,
  },
  info: {
    label: "INF",
    badge: "bg-info/10 text-info border-info/20",
    activeLabelColor: "text-info",
    rowTint: null,
    rail: null,
  },
  warn: {
    label: "WRN",
    badge: "bg-warning/10 text-warning border-warning/20",
    activeLabelColor: "text-warning",
    rowTint: "bg-warning/[0.04]",
    rail: "bg-warning/50",
  },
  error: {
    label: "ERR",
    badge: "bg-error/10 text-error border-error/20",
    activeLabelColor: "text-error",
    rowTint: "bg-error/[0.04]",
    rail: "bg-error/50",
  },
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query || !text.toLowerCase().includes(query.toLowerCase())) return <>{text}</>
  const i = text.toLowerCase().indexOf(query.toLowerCase())
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-warning/30 text-inherit">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  )
}

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}

const ROW_HEIGHT = 22

// ---------------------------------------------------------------------------
// LogViewer component
// ---------------------------------------------------------------------------

export function LogViewer({
  lines: rawLines,
  levelFilter,
  searchable = true,
  follow: initialFollow = true,
  maxLines,
  virtualizeThreshold = 500,
  defaultWrap = false,
  loading = false,
  className,
}: LogViewerProps) {
  const all = React.useMemo(() => {
    const normalized = normalizeLines(rawLines)
    return maxLines ? normalized.slice(-maxLines) : normalized
  }, [rawLines, maxLines])

  const [activeLevels, setActiveLevels] = React.useState<Set<LogLevel>>(
    new Set(levelFilter ?? LEVELS)
  )

  const [query, setQuery] = React.useState("")
  const deferredQuery = React.useDeferredValue(query.trim())

  const [wrap, setWrap] = React.useState(defaultWrap)
  const [follow, setFollow] = React.useState(initialFollow)
  const [atBottom, setAtBottom] = React.useState(true)
  const [copied, setCopied] = React.useState<string | null>(null)

  // Track visible count at last bottom position for the "N new lines" pill
  const countAtLastBottomRef = React.useRef(0)

  const visible = React.useMemo(() => {
    return all.filter((l) => {
      if (!activeLevels.has(l.level)) return false
      if (deferredQuery && !l.message.toLowerCase().includes(deferredQuery.toLowerCase())) return false
      return true
    })
  }, [all, activeLevels, deferredQuery])

  const counts = React.useMemo(() => {
    const c: Record<LogLevel, number> = { debug: 0, info: 0, warn: 0, error: 0 }
    for (const l of all) c[l.level]++
    return c
  }, [all])

  const scrollRef = React.useRef<HTMLDivElement>(null)
  const shouldVirtualize = visible.length > virtualizeThreshold

  const virtualizer = useVirtualizer({
    count: visible.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 20,
    enabled: shouldVirtualize,
  })

  // Keep countAtLastBottomRef up to date when at bottom
  React.useEffect(() => {
    if (atBottom) countAtLastBottomRef.current = visible.length
  }, [atBottom, visible.length])

  // Computed: how many new lines arrived since user scrolled away
  const newLinesPending = !atBottom
    ? Math.max(0, visible.length - countAtLastBottomRef.current)
    : 0

  // Follow tail
  React.useEffect(() => {
    if (!follow || !atBottom) return
    const el = scrollRef.current
    if (!el) return
    if (shouldVirtualize) {
      virtualizer.scrollToIndex(visible.length - 1, { align: "end" })
    } else {
      el.scrollTop = el.scrollHeight
    }
  }, [visible.length, follow, atBottom, shouldVirtualize, virtualizer])

  if (loading) {
    return <LogViewerSkeleton className={className} />
  }

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const bottom = el.scrollHeight - el.clientHeight - el.scrollTop < 32
    setAtBottom(bottom)
    if (!bottom) setFollow(false)
  }

  const jumpToLatest = () => {
    const el = scrollRef.current
    if (!el) return
    if (shouldVirtualize) {
      virtualizer.scrollToIndex(visible.length - 1, { align: "end" })
    } else {
      el.scrollTop = el.scrollHeight
    }
    setFollow(true)
    setAtBottom(true)
  }

  const flash = async (key: string, text: string) => {
    if (await copyText(text)) {
      setCopied(key)
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1200)
    }
  }

  const toggleLevel = (level: LogLevel) => {
    setActiveLevels((prev) => {
      const next = new Set(prev)
      if (next.has(level)) next.delete(level)
      else next.add(level)
      return next
    })
  }

  const renderLine = (line: LogLine, index: number, style?: React.CSSProperties) => {
    const cfg = levelCfg[line.level]
    const hasRail = cfg.rail !== null

    return (
      <div
        key={index}
        style={style}
        className={cn(
          "group relative flex items-start gap-2 font-mono text-[12.5px] leading-[22px]",
          "hover:bg-foreground/[0.03]",
          hasRail ? "pl-[6px] pr-2" : "px-2",
          cfg.rowTint,
          wrap ? "whitespace-pre-wrap break-all" : "whitespace-nowrap overflow-hidden"
        )}
      >
        {/* Left rail for warn/error */}
        {hasRail && cfg.rail && (
          <span
            className={cn("absolute left-0 top-0 bottom-0 w-[2px] shrink-0", cfg.rail)}
            aria-hidden
          />
        )}
        {/* Line number */}
        <span className="w-8 shrink-0 select-none text-right text-[11px] text-faint tabular-nums" aria-hidden>
          {index + 1}
        </span>
        {/* Timestamp */}
        {line.timestamp && (
          <span className="shrink-0 font-mono text-[11px] text-faint tabular-nums">
            {line.timestamp.length > 19 ? line.timestamp.slice(11, 23) : line.timestamp}
          </span>
        )}
        {/* Level badge */}
        <span
          aria-label={`level: ${line.level}`}
          className={cn(
            "inline-flex h-4 w-8 shrink-0 items-center justify-center rounded border text-[10px] font-medium",
            cfg.badge
          )}
        >
          {cfg.label}
        </span>
        {/* Message — always text-foreground; ANSI escape codes still honored inline */}
        <span className="flex-1 min-w-0 text-foreground">
          {deferredQuery ? (
            <Highlight text={line.message} query={deferredQuery} />
          ) : (
            <AnsiText raw={line.message} />
          )}
        </span>
      </div>
    )
  }

  return (
    <div
      data-slot="log-viewer"
      className={cn("flex flex-col overflow-hidden rounded-lg border border-border/60 bg-card text-card-foreground", className)}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 px-2 h-10 min-h-[40px]">

        {/* Level filters: segmented multi-toggle */}
        <div
          className="flex items-center rounded-md border border-border/60 bg-control p-0.5 gap-0.5"
          role="group"
          aria-label="Log level filters"
        >
          {LEVELS.map((level) => {
            const cfg = levelCfg[level]
            const active = activeLevels.has(level)
            return (
              <button
                key={level}
                type="button"
                role="checkbox"
                aria-checked={active}
                aria-label={`Show ${level} logs (${counts[level]})`}
                onClick={() => toggleLevel(level)}
                className={cn(
                  "inline-flex h-[22px] items-center gap-1 rounded-sm px-1.5 font-mono text-[11px] font-medium",
                  "transition-[color,background-color,box-shadow] duration-150",
                  active
                    ? cn("bg-surface-raised shadow-[0_0_0_1px_var(--border)]", cfg.activeLabelColor)
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {level}
                <span className={cn("tabular-nums text-[10px]", active ? "opacity-70" : "opacity-40")}>
                  {counts[level]}
                </span>
              </button>
            )
          })}
        </div>

        {/* Search */}
        {searchable && (
          <div className="relative ml-1 flex-1 min-w-[120px]">
            <MagnifyingGlassIcon
              className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 size-3 text-faint"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter lines"
              aria-label="Search log lines"
              className="h-7 pl-6 pr-2 text-[12px] font-mono"
            />
          </div>
        )}

        {/* Line count summary */}
        <span className="ml-auto font-mono text-[11px] text-muted-foreground tabular-nums">
          {visible.length} / {all.length}
        </span>

        {/* Wrap toggle */}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={wrap ? "Disable line wrap" : "Enable line wrap"}
          aria-pressed={wrap}
          title={wrap ? "Disable line wrap" : "Enable line wrap"}
          onClick={() => setWrap((w) => !w)}
          className={cn(
            "transition-[color,background-color] duration-150",
            wrap && "bg-surface-raised text-foreground"
          )}
        >
          <TextAlignJustifyIcon />
        </Button>

        {/* Copy visible */}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Copy visible lines"
          title="Copy visible lines"
          onClick={() =>
            void flash(
              "visible",
              visible.map((l) => `[${l.level.toUpperCase()}] ${l.message}`).join("\n")
            )
          }
        >
          {copied === "visible" ? (
            <CheckIcon className="text-success" />
          ) : (
            <CopyIcon />
          )}
        </Button>

        {/* Follow tail toggle */}
        <button
          type="button"
          aria-label={follow ? "Unfollow tail" : "Follow tail (auto-scroll to latest)"}
          aria-pressed={follow}
          title={follow ? "Unfollow tail" : "Follow tail (auto-scroll to latest)"}
          onClick={() => {
            setFollow((f) => !f)
            if (!follow) jumpToLatest()
          }}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-md border px-2 font-mono text-[11px] font-medium",
            "transition-[color,background-color,border-color] duration-150",
            follow
              ? "border-brand/30 bg-brand-soft text-brand-text"
              : "border-border bg-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <ArrowDownIcon className="size-3" />
          tail
        </button>
      </div>

      {/* Log body wrapper — relative for the floating new-lines pill */}
      <div className="relative flex-1 overflow-hidden">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="h-full overflow-auto py-1"
          style={{ minHeight: 120 }}
          aria-label="Log output"
          aria-live={follow ? "polite" : "off"}
          aria-atomic="false"
          aria-relevant="additions"
        >
          {shouldVirtualize ? (
            <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
              {virtualizer.getVirtualItems().map((item) =>
                renderLine(visible[item.index], item.index, {
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  transform: `translateY(${item.start}px)`,
                  height: ROW_HEIGHT,
                })
              )}
            </div>
          ) : (
            visible.map((line, i) => renderLine(line, i))
          )}

          {visible.length === 0 && (
            <p className="p-4 text-center text-[13px] text-muted-foreground">
              No log lines match the current filters.
            </p>
          )}
        </div>

        {/* Floating "N new lines" jump pill */}
        {!atBottom && newLinesPending > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center">
            <button
              type="button"
              onClick={jumpToLatest}
              className={cn(
                "pointer-events-auto inline-flex items-center gap-1.5 rounded-full",
                "border border-brand/20 bg-card/95 px-3 py-1",
                "font-mono text-[12px] font-medium text-brand-text shadow-popover",
                "transition-[opacity,transform] duration-150",
                "hover:border-brand/40 active:scale-[0.98]"
              )}
            >
              <ArrowDownIcon className="size-3" />
              {newLinesPending} new {newLinesPending === 1 ? "line" : "lines"}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
