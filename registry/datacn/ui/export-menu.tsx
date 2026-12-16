"use client"

import * as React from "react"
import {
  BracketsCurlyIcon,
  DownloadSimpleIcon,
  FilePdfIcon,
  FileTextIcon,
  StackSimpleIcon,
  TableIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// ─── Extension point ─────────────────────────────────────────────────────────

/**
 * A custom export format to inject into the export menu.
 * Pass an array of these via the `extraFormats` prop.
 *
 * The `run` function receives the rows to export and the base filename
 * (without extension). It should trigger the download or action itself.
 */
export interface ExportFormat {
  id: string
  label: string
  hint?: string
  icon?: React.ComponentType<{ className?: string }>
  run: (rows: Record<string, unknown>[], filename: string) => void | Promise<void>
}

// ─── Props ───────────────────────────────────────────────────────────────────

export interface ExportMenuProps {
  /** Rows to export. The current filtered/selected set is typically passed here. */
  data: Record<string, unknown>[]
  /** Base filename without extension. Default: "export". */
  filename?: string
  /** Formats to show. Default: all four built-in formats. */
  formats?: ("csv" | "json" | "jsonl" | "xlsx")[]
  /** Called after a built-in format file is downloaded, e.g. to show a toast. */
  onExport?: (format: "csv" | "json" | "jsonl" | "xlsx", rowCount: number) => void
  /**
   * Extra formats appended after the built-in ones.
   * Each format supplies its own `run` function; no new npm dependencies are added
   * by this component itself.
   */
  extraFormats?: ExportFormat[]
  /**
   * Add a built-in "PDF (print)" option that uses a print stylesheet and
   * window.print(). No new dependencies.
   *
   * Note: repeated headers across pages rely on `thead { display: table-header-group }`.
   * This works in Chromium and Firefox. Safari support for this CSS property has
   * historically been unreliable; test on Safari before shipping to Safari users.
   *
   * Default: false.
   */
  includePdf?: boolean
  /**
   * Called when an extra format or the PDF option runs.
   * The four built-in formats use `onExport` instead, so existing callers that
   * annotate `onExport` with the current four-format union are unaffected.
   */
  onExtraExport?: (id: string) => void
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function ExportMenuSkeleton({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-busy="true"
      data-slot="export-menu-skeleton"
      className={cn("inline-flex", className)}
    >
      <span className="sr-only">Loading ...</span>
      <Skeleton className="h-7 w-20 rounded-md" />
    </span>
  )
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function cellText(value: unknown): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function clientDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

interface FormatDef {
  label: string
  hint: string
  icon: React.ComponentType<{ className?: string }>
  run: () => void | Promise<void>
}

// ─── Component ───────────────────────────────────────────────────────────────

export function ExportMenu({
  data,
  filename = "export",
  formats = ["csv", "json", "jsonl", "xlsx"],
  onExport,
  extraFormats,
  includePdf = false,
  onExtraExport,
  loading = false,
  className,
}: ExportMenuProps) {
  if (loading) return <ExportMenuSkeleton className={className} />
  const exportCsv = async () => {
    const Papa = (await import("papaparse")).default
    const csv = Papa.unparse(data)
    clientDownload(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      `${filename}.csv`
    )
    onExport?.("csv", data.length)
  }

  const exportJson = () => {
    const json = JSON.stringify(data, null, 2)
    clientDownload(
      new Blob([json], { type: "application/json" }),
      `${filename}.json`
    )
    onExport?.("json", data.length)
  }

  const exportJsonl = () => {
    const jsonl = data.map((r) => JSON.stringify(r)).join("\n")
    clientDownload(
      new Blob([jsonl], { type: "application/x-ndjson" }),
      `${filename}.jsonl`
    )
    onExport?.("jsonl", data.length)
  }

  const exportXlsx = async () => {
    const XLSX = await import("xlsx")
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1")
    XLSX.writeFile(wb, `${filename}.xlsx`)
    onExport?.("xlsx", data.length)
  }

  const exportPdf = () => {
    const colKeys = Array.from(new Set(data.flatMap((r) => Object.keys(r))))
    const headers = colKeys.map((k) => `<th>${escHtml(k)}</th>`).join("")
    const bodyRows = data
      .map(
        (r) =>
          `<tr>${colKeys
            .map((k) => `<td>${escHtml(cellText(r[k]))}</td>`)
            .join("")}</tr>`
      )
      .join("")

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escHtml(filename)}</title>
<style>
  body { font-family: system-ui, sans-serif; font-size: 11px; margin: 1cm; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #ccc; padding: 3px 6px; text-align: left; vertical-align: top; word-break: break-word; }
  th { background: #f0f0f0; font-weight: 600; }
  /* thead { display: table-header-group } repeats headers on each page in Chromium and Firefox.
     Safari support has historically been unreliable; test on Safari before relying on it. */
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
</style>
</head>
<body>
<table>
  <thead><tr>${headers}</tr></thead>
  <tbody>${bodyRows}</tbody>
</table>
</body>
</html>`

    const iframe = document.createElement("iframe")
    iframe.setAttribute("aria-hidden", "true")
    iframe.style.cssText =
      "position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;border:none;opacity:0;"
    document.body.appendChild(iframe)

    const iframeDoc = iframe.contentDocument ?? iframe.contentWindow?.document
    if (!iframeDoc) {
      document.body.removeChild(iframe)
      return
    }

    iframeDoc.open()
    iframeDoc.write(html)
    iframeDoc.close()

    const iframeWin = iframe.contentWindow
    if (!iframeWin) {
      document.body.removeChild(iframe)
      return
    }

    const cleanup = () => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
    }

    if ("onafterprint" in iframeWin) {
      iframeWin.addEventListener("afterprint", cleanup, { once: true })
    } else {
      // Fallback for environments without afterprint support
      setTimeout(cleanup, 2000)
    }

    iframeWin.print()
    onExtraExport?.("pdf")
  }

  const allBuiltinFormats: Record<string, FormatDef> = {
    csv: {
      label: "CSV",
      hint: "Opens in Excel and Sheets",
      icon: FileTextIcon,
      run: exportCsv,
    },
    json: {
      label: "JSON",
      hint: "Nested objects preserved",
      icon: BracketsCurlyIcon,
      run: exportJson,
    },
    jsonl: {
      label: "JSON Lines",
      hint: "One record per line",
      icon: StackSimpleIcon,
      run: exportJsonl,
    },
    xlsx: {
      label: "Excel",
      hint: "Opens in Excel and Numbers",
      icon: TableIcon,
      run: exportXlsx,
    },
  }

  if (!data.length) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        title={`${data.length} ${data.length === 1 ? "row" : "rows"}`}
        className={cn(
          "group/button inline-flex h-7 shrink-0 cursor-default items-center gap-1 rounded-md border border-border bg-background px-2.5 text-[0.8rem] font-medium text-foreground transition-[color,background-color,border-color,opacity] duration-150 outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-brand/60 disabled:pointer-events-none disabled:opacity-50 motion-safe:active:scale-[0.98] dark:border-input dark:bg-input/30 dark:hover:bg-input/50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
          className
        )}
        aria-label="Export data"
      >
        <DownloadSimpleIcon className="size-3.5" />
        Export
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {formats.map((fmt) => {
          const def = allBuiltinFormats[fmt]
          if (!def) return null
          const Icon = def.icon
          return (
            <DropdownMenuItem
              key={fmt}
              onClick={def.run}
              className="gap-2.5 py-2"
            >
              <Icon className="size-3.5 shrink-0 text-muted-foreground" />
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium leading-none">
                  {def.label}
                </span>
                <span className="text-[11px] leading-none text-muted-foreground">
                  {def.hint}
                </span>
              </div>
            </DropdownMenuItem>
          )
        })}

        {includePdf && (
          <DropdownMenuItem onClick={exportPdf} className="gap-2.5 py-2">
            <FilePdfIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <div className="flex flex-col gap-0.5">
              <span className="text-[13px] font-medium leading-none">
                PDF (print)
              </span>
              <span className="text-[11px] leading-none text-muted-foreground">
                Opens print dialog
              </span>
            </div>
          </DropdownMenuItem>
        )}

        {extraFormats?.map((fmt) => {
          const Icon = fmt.icon
          return (
            <DropdownMenuItem
              key={fmt.id}
              onClick={async () => {
                await fmt.run(data, filename)
                onExtraExport?.(fmt.id)
              }}
              className="gap-2.5 py-2"
            >
              {Icon && <Icon className="size-3.5 shrink-0 text-muted-foreground" />}
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium leading-none">
                  {fmt.label}
                </span>
                {fmt.hint && (
                  <span className="text-[11px] leading-none text-muted-foreground">
                    {fmt.hint}
                  </span>
                )}
              </div>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
