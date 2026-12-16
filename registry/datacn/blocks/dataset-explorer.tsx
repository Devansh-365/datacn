"use client"

import * as React from "react"
import { XIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { DatasetTable, type ColumnDef } from "@/registry/datacn/ui/dataset-table"
import { JsonViewer } from "@/registry/datacn/ui/json-viewer"

export interface DatasetExplorerProps {
  /** Array of row objects to display. Columns are inferred from keys if not provided. */
  data: Record<string, unknown>[]
  /** Optional column configuration. Auto-inferred from data if omitted. */
  columns?: ColumnDef[]
  /** Base filename used when exporting (without extension). */
  exportFilename?: string
  /** Show a loading skeleton instead of content. Default false. */
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function DatasetExplorerSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="dataset-explorer-skeleton"
      className={cn("flex gap-4", className)}
    >
      <span className="sr-only">Loading dataset explorer...</span>
      {/* Table area */}
      <div className="min-w-0 flex-1 overflow-hidden rounded-lg border bg-card">
        {/* Toolbar */}
        <div className="flex h-10 items-center gap-2 border-b px-3">
          <Skeleton className="h-7 w-48 rounded-md" />
          <Skeleton className="ml-auto size-7 rounded-md" />
          <Skeleton className="size-7 rounded-md" />
        </div>
        {/* Header */}
        <div className="flex items-center gap-4 border-b bg-muted/30 px-3 py-2">
          {[120, 200, 90, 80, 100].map((w, i) => (
            <Skeleton key={i} className="h-3 rounded-sm" style={{ width: w }} />
          ))}
        </div>
        {/* Rows */}
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b px-3 py-2.5 last:border-0">
            {[120, 200, 90, 80, 100].map((w, j) => (
              <Skeleton key={j} className="h-3 rounded-sm" style={{ width: w * 0.7 + j * 10 }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function DatasetExplorer({
  data,
  columns,
  exportFilename,
  loading = false,
  className,
}: DatasetExplorerProps) {
  const [selectedRow, setSelectedRow] = React.useState<Record<string, unknown> | null>(null)

  const handleRowClick = React.useCallback(
    (row: Record<string, unknown>) => {
      setSelectedRow((prev) => (prev === row ? null : row))
    },
    []
  )

  if (loading) {
    return <DatasetExplorerSkeleton className={className} />
  }

  return (
    <div
      className={cn("flex gap-4", className)}
      aria-label="Dataset explorer"
    >
      {/* Table */}
      <div className="min-w-0 flex-1">
        <DatasetTable
          data={data}
          columns={columns}
          selectable
          exportable
          exportFilename={exportFilename}
          onRowClick={handleRowClick}
        />
      </div>

      {/* Side panel: row inspector */}
      {selectedRow && (
        <aside
          aria-label="Row inspector"
          className="hidden w-[360px] shrink-0 lg:block"
        >
          <div className="sticky top-4 overflow-hidden rounded-lg border bg-card">
            <div className="flex items-center justify-between border-b px-3 py-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Row
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedRow(null)}
                aria-label="Close row inspector"
                className="size-6 p-0"
              >
                <XIcon className="size-3.5" />
              </Button>
            </div>
            <JsonViewer
              data={selectedRow}
              defaultExpanded={2}
              maxHeight={520}
              searchable={false}
              copyable={false}
            />
          </div>
        </aside>
      )}
    </div>
  )
}
