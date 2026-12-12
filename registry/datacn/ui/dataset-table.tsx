"use client"

import * as React from "react"
import { useVirtualizer } from "@tanstack/react-virtual"
import {
  ArrowSquareOutIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpDownIcon,
  CaretUpIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  XIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ExportMenu } from "@/registry/datacn/ui/export-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// ---- Types ----------------------------------------------------------------

export interface ColumnDef {
  key: string
  label?: string
  sortable?: boolean
  filterable?: boolean
  align?: "left" | "right" | "center"
  render?: (value: unknown, row: Record<string, unknown>) => React.ReactNode
  width?: number | string
}

export interface DatasetTableProps {
  data: Record<string, unknown>[]
  columns?: ColumnDef[]
  sortable?: boolean
  filterable?: boolean
  pagination?: boolean | { pageSize: number }
  selectable?: boolean
  exportable?: boolean
  maxHeight?: string | number
  virtualize?: boolean | number
  onRowClick?: (row: Record<string, unknown>, index: number) => void
  onSelectionChange?: (selected: Record<string, unknown>[]) => void
  className?: string
  emptyMessage?: string
  exportFilename?: string
}

// ---- Helpers ---------------------------------------------------------------

function inferColumns(data: Record<string, unknown>[]): ColumnDef[] {
  const keys = new Set<string>()
  for (const row of data) for (const k of Object.keys(row)) keys.add(k)
  return Array.from(keys).map((key) => ({ key }))
}

type SortDir = "asc" | "desc" | null

function compareValues(a: unknown, b: unknown): number {
  if (a === null || a === undefined) return 1
  if (b === null || b === undefined) return -1
  if (typeof a === "string" && typeof b === "string") {
    const da = Date.parse(a)
    const db = Date.parse(b)
    if (!isNaN(da) && !isNaN(db)) return da - db
    return a.localeCompare(b, undefined, { sensitivity: "base" })
  }
  if (typeof a === "number" && typeof b === "number") return a - b
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b)
  return String(a).localeCompare(String(b), undefined, { sensitivity: "base" })
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

function formatLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase())
    .trim()
}

// ---- Type detection --------------------------------------------------------

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T[\d:.Z+\-]+$/
const URL_RE = /^https?:\/\//
const CURRENCY_KEY_RE = /price|cost|usd|eur|gbp|revenue|amount|fee|salary|wage|earning/i

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && ISO_DATE_RE.test(value) && !isNaN(Date.parse(value))
}

function isUrl(value: unknown): value is string {
  return typeof value === "string" && URL_RE.test(value)
}

function isCurrencyKey(key: string): boolean {
  return CURRENCY_KEY_RE.test(key)
}

const SHORT_DATE_FMT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

const LONG_DATE_FMT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "UTC",
  hour12: false,
})

// ---- URL cell --------------------------------------------------------------

function UrlCell({ value }: { value: string }) {
  let hostname = value
  let path = ""
  try {
    const u = new URL(value)
    hostname = u.hostname
    path = u.pathname + (u.search || "")
  } catch {
    // keep raw value
  }

  return (
    <span className="group/url inline-flex max-w-[260px] items-center gap-0.5 min-w-0">
      <a
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        title={value}
        className="inline-flex min-w-0 items-baseline gap-0 font-mono text-[12px] hover:underline"
        onClick={(e) => e.stopPropagation()}
        tabIndex={-1}
      >
        <span className="shrink-0 text-muted-foreground">{hostname}</span>
        {path && path !== "/" && (
          <span className="truncate text-foreground">{path}</span>
        )}
      </a>
      <ArrowSquareOutIcon
        className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-100 group-hover/url:opacity-100"
        aria-hidden
      />
    </span>
  )
}

// ---- Smart cell ------------------------------------------------------------

function SmartCell({ value, colKey }: { value: unknown; colKey: string }) {
  const [expanded, setExpanded] = React.useState(false)

  if (value === null || value === undefined) {
    return <span className="font-mono text-[12px] text-faint">null</span>
  }

  if (typeof value === "boolean") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            value ? "bg-success" : "bg-muted-foreground"
          )}
          aria-hidden
        />
        <span className="font-mono text-[12px] text-muted-foreground">{String(value)}</span>
      </span>
    )
  }

  if (isIsoDate(value)) {
    const d = new Date(value)
    return (
      <time
        dateTime={value}
        title={LONG_DATE_FMT.format(d) + " UTC"}
        className="font-mono text-[12px] tabular-nums text-muted-foreground whitespace-nowrap"
      >
        {SHORT_DATE_FMT.format(d)}
      </time>
    )
  }

  if (isUrl(value)) {
    return <UrlCell value={value} />
  }

  if (typeof value === "number") {
    if (isCurrencyKey(colKey)) {
      return (
        <span className="block font-mono text-[12px] tabular-nums text-right">
          {new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            minimumFractionDigits: 2,
          }).format(value)}
        </span>
      )
    }
    return (
      <span className="block font-mono text-[12px] tabular-nums text-right text-foreground">
        {value.toLocaleString()}
      </span>
    )
  }

  if (typeof value === "object") {
    const isArr = Array.isArray(value)
    const count = isArr
      ? (value as unknown[]).length
      : Object.keys(value as object).length
    const label = isArr ? `${count} items` : `${count} keys`
    return (
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setExpanded((v) => !v)
          }}
          className="inline-flex items-center gap-0.5 rounded-sm bg-surface px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors duration-100 hover:bg-surface-raised"
          aria-expanded={expanded}
          aria-label={expanded ? "Collapse" : "Expand nested value"}
        >
          {label}
          {expanded ? (
            <CaretUpIcon className="size-2.5" />
          ) : (
            <CaretDownIcon className="size-2.5" />
          )}
        </button>
        {expanded && (
          <span className="whitespace-pre-wrap font-mono text-[11px] text-muted-foreground">
            {JSON.stringify(value, null, 2)}
          </span>
        )}
      </span>
    )
  }

  // String
  return <span className="text-[13px]">{String(value)}</span>
}

// ---- Filter chip -----------------------------------------------------------

function FilterChip({
  label,
  onRemove,
}: {
  label: string
  onRemove: () => void
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-brand-soft px-2 py-0.5 font-mono text-[11px] text-brand-text">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove filter: ${label}`}
        className="rounded-sm text-brand-text/70 transition-colors duration-100 hover:text-brand-text"
      >
        <XIcon className="size-3" />
      </button>
    </span>
  )
}

// ---- Filter panel (floating input) ----------------------------------------

interface FilterPanelProps {
  value: string
  onChange: (v: string) => void
  ariaLabel: string
  /** Viewport position under the filter button that opened the panel. */
  pos: { top: number; left: number }
  onClose: () => void
}

function FilterPanel({ value, onChange, ariaLabel, pos, onClose }: FilterPanelProps) {

  return (
    <div
      style={{ top: pos.top, left: pos.left }}
      className="fixed z-50 w-52 rounded-md bg-popover p-2 shadow-popover"
    >
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose()
        }}
        aria-label={ariaLabel}
        placeholder="Filter..."
        className="h-7 text-[12px]"
        autoFocus
      />
    </div>
  )
}

// ---- Pagination bar --------------------------------------------------------

function PaginationBar({
  page,
  pageCount,
  pageSize,
  total,
  onPage,
  onPageSizeChange,
}: {
  page: number
  pageCount: number
  pageSize: number
  total: number
  onPage: (p: number) => void
  onPageSizeChange: (size: number) => void
}) {
  const start = page * pageSize + 1
  const end = Math.min((page + 1) * pageSize, total)
  return (
    <div className="flex h-8 items-center justify-between gap-2 border-t border-border/60 px-3 text-[11px] tabular-nums text-muted-foreground">
      <span aria-live="polite">
        {start}-{end} of {total}
      </span>
      <div className="flex items-center gap-2">
        <span className="hidden sm:inline">Rows</span>
        <Select
          value={String(pageSize)}
          onValueChange={(v) => onPageSizeChange(Number(v))}
        >
          <SelectTrigger size="sm" className="h-6 min-w-[3.5rem] gap-1 text-[11px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[10, 25, 50, 100].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={page === 0}
            onClick={() => onPage(page - 1)}
            aria-label="Previous page"
            className="size-6"
          >
            <CaretLeftIcon className="size-3.5" />
          </Button>
          <span className="min-w-[3rem] text-center">
            {page + 1} / {pageCount}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={page >= pageCount - 1}
            onClick={() => onPage(page + 1)}
            aria-label="Next page"
            className="size-6"
          >
            <CaretRightIcon className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}

// ---- Main component -------------------------------------------------------

const DEFAULT_PAGE_SIZE = 25
const DEFAULT_VIRTUALIZE_THRESHOLD = 500

export function DatasetTable({
  data,
  columns: columnsProp,
  sortable = true,
  filterable = false,
  pagination = true,
  selectable = false,
  exportable = true,
  maxHeight = "480px",
  virtualize = DEFAULT_VIRTUALIZE_THRESHOLD,
  onRowClick,
  onSelectionChange,
  className,
  emptyMessage = "No data",
  exportFilename = "export",
}: DatasetTableProps) {
  const columns = React.useMemo(
    () => columnsProp ?? inferColumns(data),
    [columnsProp, data]
  )

  const initialPageSize =
    pagination === false
      ? Infinity
      : typeof pagination === "object"
        ? pagination.pageSize
        : DEFAULT_PAGE_SIZE

  const [sortKey, setSortKey] = React.useState<string | null>(null)
  const [sortDir, setSortDir] = React.useState<SortDir>(null)
  const [filters, setFilters] = React.useState<Record<string, string>>({})
  const [globalSearch, setGlobalSearch] = React.useState("")
  const [page, setPage] = React.useState(0)
  const [localPageSize, setLocalPageSize] = React.useState(initialPageSize)
  const [selected, setSelected] = React.useState<Set<number>>(new Set())
  const [openFilterCol, setOpenFilterCol] = React.useState<string | null>(null)

  // Track funnel button elements for popover positioning
  const [filterPos, setFilterPos] = React.useState({ top: 0, left: 0 })

  const deferredSearch = React.useDeferredValue(globalSearch.trim().toLowerCase())
  const deferredFilters = React.useDeferredValue(filters)

  const pageSize = localPageSize

  // Filter
  const filtered = React.useMemo(() => {
    let rows = data
    for (const [key, q] of Object.entries(deferredFilters)) {
      if (!q) continue
      const lq = q.toLowerCase()
      rows = rows.filter((r) => cellText(r[key]).toLowerCase().includes(lq))
    }
    if (deferredSearch) {
      rows = rows.filter((r) =>
        columns.some((col) => cellText(r[col.key]).toLowerCase().includes(deferredSearch))
      )
    }
    return rows
  }, [data, deferredFilters, deferredSearch, columns])

  // Sort
  const sorted = React.useMemo(() => {
    if (!sortKey || !sortDir) return filtered
    return [...filtered].sort((a, b) => {
      const cmp = compareValues(a[sortKey], b[sortKey])
      return sortDir === "asc" ? cmp : -cmp
    })
  }, [filtered, sortKey, sortDir])

  // Pagination
  const isUnpaginated = pagination === false
  const pageCount = Math.max(
    1,
    isUnpaginated ? 1 : Math.ceil(sorted.length / pageSize)
  )
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = isUnpaginated
    ? sorted
    : sorted.slice(safePage * pageSize, (safePage + 1) * pageSize)

  React.useEffect(() => {
    setPage(0)
  }, [deferredSearch, deferredFilters, sortKey, sortDir])

  // Sync local page size if pagination prop changes
  React.useEffect(() => {
    if (initialPageSize !== Infinity) setLocalPageSize(initialPageSize)
  }, [initialPageSize])

  // Virtualization
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const shouldVirtualize =
    pagination === false &&
    (virtualize === true ||
      (typeof virtualize === "number" && pageRows.length > virtualize))
  const virtualizer = useVirtualizer({
    count: pageRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 36,
    overscan: 10,
    enabled: shouldVirtualize,
  })

  // Selection
  const toggleRow = (idx: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      onSelectionChange?.(Array.from(next).map((i) => sorted[i]))
      return next
    })
  }

  const toggleAll = () => {
    if (selected.size === sorted.length) {
      setSelected(new Set())
      onSelectionChange?.([])
    } else {
      const all = new Set(sorted.map((_, i) => i))
      setSelected(all)
      onSelectionChange?.(sorted)
    }
  }

  const handleSort = (key: string) => {
    if (!sortable) return
    if (sortKey === key) {
      if (sortDir === "asc") setSortDir("desc")
      else if (sortDir === "desc") {
        setSortKey(null)
        setSortDir(null)
      } else setSortDir("asc")
    } else {
      setSortKey(key)
      setSortDir("asc")
    }
  }

  const exportData =
    selected.size > 0 ? Array.from(selected).map((i) => sorted[i]) : filtered

  const renderSortIcon = (key: string) => {
    if (sortKey !== key)
      return (
        <CaretUpDownIcon className="size-3 opacity-0 transition-opacity duration-100 group-hover/head:opacity-40" />
      )
    if (sortDir === "asc") return <CaretUpIcon className="size-3 text-brand" />
    return <CaretDownIcon className="size-3 text-brand" />
  }

  // Active filter keys
  const activeFilters = Object.entries(filters).filter(([, v]) => v)

  const renderHeaderCell = (col: ColumnDef) => {
    const isFilterable = filterable && col.filterable !== false
    const hasActiveFilter = !!(filters[col.key])
    const label = col.label ?? formatLabel(col.key)
    const colIsSortable = sortable && col.sortable !== false

    return (
      <TableHead
        key={col.key}
        scope="col"
        aria-sort={
          sortKey === col.key
            ? sortDir === "asc"
              ? "ascending"
              : "descending"
            : "none"
        }
        style={col.width ? { width: col.width } : undefined}
        className="h-9 px-3 py-0 align-middle"
      >
        <div className="group/head inline-flex items-center gap-1">
          {colIsSortable ? (
            <button
              type="button"
              onClick={() => handleSort(col.key)}
              className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground transition-colors duration-100 hover:text-foreground"
            >
              {label}
              {renderSortIcon(col.key)}
            </button>
          ) : (
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </span>
          )}

          {isFilterable && (
            <button
              type="button"
              aria-label={`Open filter: ${label}`}
              aria-expanded={openFilterCol === col.key}
              onClick={(e) => {
                e.stopPropagation()
                const rect = e.currentTarget.getBoundingClientRect()
                setFilterPos({ top: rect.bottom + 4, left: rect.left })
                setOpenFilterCol(openFilterCol === col.key ? null : col.key)
              }}
              className={cn(
                "inline-flex size-5 items-center justify-center rounded-sm transition-[color,background-color,opacity] duration-100",
                "hover:bg-foreground/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
                hasActiveFilter || openFilterCol === col.key
                  ? "text-brand opacity-100"
                  : "text-muted-foreground opacity-0 group-hover/head:opacity-100"
              )}
            >
              <FunnelIcon className="size-3" weight={hasActiveFilter ? "fill" : "regular"} />
            </button>
          )}
        </div>
      </TableHead>
    )
  }

  const renderBodyCell = (col: ColumnDef, row: Record<string, unknown>) => (
    <TableCell
      key={col.key}
      className={cn(
        "h-9 px-3 py-0 align-middle",
        col.align === "right" && "text-right",
        col.align === "center" && "text-center"
      )}
    >
      {col.render ? col.render(row[col.key], row) : <SmartCell value={row[col.key]} colKey={col.key} />}
    </TableCell>
  )

  const renderRows = () => {
    if (shouldVirtualize) {
      return (
        <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
          {virtualizer.getVirtualItems().map((item) => {
            const row = pageRows[item.index]
            const globalIdx = isUnpaginated
              ? item.index
              : safePage * pageSize + item.index
            const isSelected = selected.has(globalIdx)
            return (
              <tr
                key={item.index}
                data-state={isSelected ? "selected" : undefined}
                onClick={() => onRowClick?.(row, globalIdx)}
                className={cn(
                  "group/row absolute left-0 right-0 border-b transition-colors duration-100 hover:bg-foreground/[0.03]",
                  isSelected && "bg-brand-soft [box-shadow:inset_2px_0_0_var(--color-brand)]",
                  onRowClick && "cursor-pointer"
                )}
                style={{ top: item.start, height: item.size }}
              >
                {selectable && (
                  <td className="h-9 w-8 px-2 align-middle">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleRow(globalIdx)}
                      aria-label={`Select row ${globalIdx + 1}`}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </td>
                )}
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "h-9 px-3 py-0 align-middle whitespace-nowrap",
                      col.align === "right" && "text-right",
                      col.align === "center" && "text-center"
                    )}
                  >
                    {col.render ? col.render(row[col.key], row) : <SmartCell value={row[col.key]} colKey={col.key} />}
                  </td>
                ))}
              </tr>
            )
          })}
        </div>
      )
    }

    return pageRows.map((row, i) => {
      const globalIdx = isUnpaginated ? i : safePage * pageSize + i
      const isSelected = selected.has(globalIdx)
      return (
        <TableRow
          key={globalIdx}
          data-state={isSelected ? "selected" : undefined}
          onClick={() => onRowClick?.(row, globalIdx)}
          className={cn(
            "group/row h-9 border-b border-border/60 transition-colors duration-100",
            "hover:bg-foreground/[0.03]",
            isSelected &&
              "bg-brand-soft hover:bg-brand-soft [box-shadow:inset_2px_0_0_var(--color-brand)]",
            onRowClick && "cursor-pointer"
          )}
        >
          {selectable && (
            <TableCell className="h-9 w-8 px-2 py-0 align-middle">
              <Checkbox
                checked={isSelected}
                onCheckedChange={() => toggleRow(globalIdx)}
                aria-label={`Select row ${globalIdx + 1}`}
                onClick={(e) => e.stopPropagation()}
              />
            </TableCell>
          )}
          {columns.map((col) => renderBodyCell(col, row))}
        </TableRow>
      )
    })
  }

  if (!data.length) {
    return (
      <div
        className={cn(
          "flex min-h-32 items-center justify-center rounded-lg border bg-card text-[13px] text-muted-foreground",
          className
        )}
      >
        {emptyMessage}
      </div>
    )
  }

  return (
    <div
      data-slot="dataset-table"
      className={cn("flex flex-col overflow-hidden rounded-lg border bg-card", className)}
    >
      {/* Filter backdrop */}
      {openFilterCol && (
        <div
          className="fixed inset-0 z-40"
          onMouseDown={() => setOpenFilterCol(null)}
          aria-hidden
        />
      )}

      {/* Filter panel (floating) */}
      {openFilterCol && (
        <FilterPanel
          value={filters[openFilterCol] ?? ""}
          onChange={(v) =>
            setFilters((f) => ({ ...f, [openFilterCol]: v }))
          }
          ariaLabel={`Filter by ${columns.find((c) => c.key === openFilterCol)?.label ?? formatLabel(openFilterCol)}`}
          pos={filterPos}
          onClose={() => setOpenFilterCol(null)}
        />
      )}

      {/* Toolbar */}
      <div className="flex flex-col border-b border-border/60">
        <div className="flex h-10 items-center gap-1.5 px-3">
          <div className="relative min-w-40 flex-1">
            <MagnifyingGlassIcon
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search all columns"
              aria-label="Search rows"
              className="h-7 pl-8 pr-8 text-[13px]"
            />
            {globalSearch && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setGlobalSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors duration-100 hover:text-foreground"
              >
                <XIcon className="size-3.5" />
              </button>
            )}
          </div>
          <span
            aria-live="polite"
            className="shrink-0 text-[12px] tabular-nums text-muted-foreground"
          >
            {filtered.length} {filtered.length === 1 ? "row" : "rows"}
          </span>
          {exportable && (
            <ExportMenu data={exportData} filename={exportFilename} />
          )}
        </div>

        {/* Active filter chips */}
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border/40 px-3 py-1.5">
            <span className="text-[11px] text-muted-foreground">Filters:</span>
            {activeFilters.map(([key, val]) => (
              <FilterChip
                key={key}
                label={`${columns.find((c) => c.key === key)?.label ?? formatLabel(key)}: ${val}`}
                onRemove={() =>
                  setFilters((f) => {
                    const next = { ...f }
                    delete next[key]
                    return next
                  })
                }
              />
            ))}
            <button
              type="button"
              onClick={() => setFilters({})}
              className="text-[11px] text-muted-foreground transition-colors duration-100 hover:text-foreground"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div
        ref={scrollRef}
        className="overflow-auto"
        style={{ maxHeight }}
      >
        {shouldVirtualize ? (
          <table className="w-full caption-bottom text-sm">
            <thead className="sticky top-0 z-10 bg-card [&_tr]:border-b">
              <tr>
                {selectable && (
                  <th scope="col" className="h-9 w-8 px-2 py-0 align-middle">
                    <Checkbox
                      checked={
                        selected.size === sorted.length && sorted.length > 0
                      }
                      onCheckedChange={toggleAll}
                      aria-label="Select all rows"
                    />
                  </th>
                )}
                {columns.map((col) => {
                  const label = col.label ?? formatLabel(col.key)
                  const isFilterable = filterable && col.filterable !== false
                  const hasActiveFilter = !!(filters[col.key])
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={
                        sortKey === col.key
                          ? sortDir === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className="h-9 px-3 py-0 text-left align-middle whitespace-nowrap"
                      style={col.width ? { width: col.width } : undefined}
                    >
                      <div className="group/head inline-flex items-center gap-1">
                        {sortable && col.sortable !== false ? (
                          <button
                            type="button"
                            onClick={() => handleSort(col.key)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground transition-colors duration-100 hover:text-foreground"
                          >
                            {label}
                            {renderSortIcon(col.key)}
                          </button>
                        ) : (
                          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                            {label}
                          </span>
                        )}
                        {isFilterable && (
                          <button
                            type="button"
                            aria-label={`Open filter: ${label}`}
                            aria-expanded={openFilterCol === col.key}
                            onClick={(e) => {
                              e.stopPropagation()
                              const rect = e.currentTarget.getBoundingClientRect()
                              setFilterPos({ top: rect.bottom + 4, left: rect.left })
                              setOpenFilterCol(
                                openFilterCol === col.key ? null : col.key
                              )
                            }}
                            className={cn(
                              "inline-flex size-5 items-center justify-center rounded-sm transition-[color,background-color,opacity] duration-100",
                              "hover:bg-foreground/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
                              hasActiveFilter || openFilterCol === col.key
                                ? "text-brand opacity-100"
                                : "text-muted-foreground opacity-0 group-hover/head:opacity-100"
                            )}
                          >
                            <FunnelIcon
                              className="size-3"
                              weight={hasActiveFilter ? "fill" : "regular"}
                            />
                          </button>
                        )}
                      </div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody style={{ position: "relative" }}>{renderRows()}</tbody>
          </table>
        ) : (
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-card">
              <TableRow className="border-b border-border/60 hover:bg-transparent">
                {selectable && (
                  <TableHead className="h-9 w-8 px-2 py-0 align-middle">
                    <Checkbox
                      checked={
                        selected.size === sorted.length && sorted.length > 0
                      }
                      onCheckedChange={toggleAll}
                      aria-label="Select all rows"
                    />
                  </TableHead>
                )}
                {columns.map(renderHeaderCell)}
              </TableRow>
            </TableHeader>
            <TableBody>{renderRows()}</TableBody>
          </Table>
        )}
      </div>

      {/* Pagination */}
      {pagination !== false && pageCount > 1 && (
        <PaginationBar
          page={safePage}
          pageCount={pageCount}
          pageSize={pageSize}
          total={sorted.length}
          onPage={setPage}
          onPageSizeChange={(size) => {
            setLocalPageSize(size)
            setPage(0)
          }}
        />
      )}
    </div>
  )
}
