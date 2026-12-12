"use client"

import * as React from "react"
import Papa from "papaparse"
import * as XLSX from "xlsx"
import {
  BracketsCurlyIcon,
  DownloadSimpleIcon,
  FileTextIcon,
  StackSimpleIcon,
  TableIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export interface ExportMenuProps {
  /** Rows to export. The current filtered/selected set is typically passed here. */
  data: Record<string, unknown>[]
  /** Base filename without extension. Default: "export". */
  filename?: string
  /** Formats to show. Default: all four. */
  formats?: ("csv" | "json" | "jsonl" | "xlsx")[]
  /** Called after a file is downloaded, e.g. to show a toast. */
  onExport?: (format: "csv" | "json" | "jsonl" | "xlsx", rowCount: number) => void
  className?: string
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
  run: () => void
}

export function ExportMenu({
  data,
  filename = "export",
  formats = ["csv", "json", "jsonl", "xlsx"],
  onExport,
  className,
}: ExportMenuProps) {
  const exportCsv = () => {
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

  const exportXlsx = () => {
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1")
    XLSX.writeFile(wb, `${filename}.xlsx`)
    onExport?.("xlsx", data.length)
  }

  const allFormats: Record<string, FormatDef> = {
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
          const def = allFormats[fmt]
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
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
