"use client"

import { useMemo, useState } from "react"
import { SparkleIcon, TableIcon, XIcon } from "@phosphor-icons/react"
import Papa from "papaparse"
import { DatasetTable } from "@/registry/datacn/ui/dataset-table"
import { FileDrop, ToolButton, UploadButton } from "@/components/site/file-drop"
import { track } from "@/lib/track"

type Parsed =
  | { ok: true; rows: Record<string, unknown>[]; rowCount: number }
  | { ok: false; error: string }
  | null

function parseCsv(text: string): Parsed {
  if (!text.trim()) return null
  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
  })
  if (result.errors.length && !result.data.length) {
    return { ok: false, error: result.errors[0]?.message ?? "Could not parse CSV" }
  }
  return { ok: true, rows: result.data, rowCount: result.data.length }
}

export function CsvViewerTool() {
  const [text, setText] = useState("")
  const parsed = useMemo(() => parseCsv(text), [text])

  const loadSample = async () => {
    const res = await fetch("/fixtures/dataset.csv")
    setText(await res.text())
    track("tool_used", { tool: "csv-viewer", action: "sample" })
  }

  const size = new Blob([text]).size

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <FileDrop accept=".csv,text/csv" onText={(t) => setText(t)}>
        <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b p-2">
            <UploadButton accept=".csv,text/csv" onText={(t) => setText(t)} />
            <ToolButton onClick={loadSample}><SparkleIcon className="size-3.5" /> Sample</ToolButton>
            <ToolButton disabled={!text} onClick={() => setText("")}><XIcon className="size-3.5" /> Clear</ToolButton>
            <span className="ml-auto pr-1 text-xs text-muted-foreground tabular-nums">
              {size > 1024 ? `${(size / 1024).toFixed(1)} KB` : `${size} B`}
            </span>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            aria-label="CSV input"
            placeholder="Paste CSV here, drop a .csv file, or load the sample dataset."
            className="min-h-[420px] flex-1 resize-none bg-transparent p-4 font-mono text-[12.5px] leading-relaxed outline-none placeholder:text-muted-foreground lg:min-h-[520px]"
          />
          {parsed && !parsed.ok && (
            <p role="alert" className="border-t bg-error/10 px-4 py-2 font-mono text-xs text-error">{parsed.error}</p>
          )}
        </div>
      </FileDrop>

      <div className="flex flex-col gap-2">
        {parsed?.ok ? (
          <>
            <p className="text-[13px] text-muted-foreground tabular-nums" aria-live="polite">
              {parsed.rowCount.toLocaleString()} {parsed.rowCount === 1 ? "row" : "rows"} parsed
            </p>
            <DatasetTable
              data={parsed.rows}
              sortable
              filterable
              pagination={{ pageSize: 25 }}
              exportable
              exportFilename="data"
              maxHeight={500}
            />
          </>
        ) : (
          <div className="grid min-h-[420px] flex-1 place-items-center rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground lg:min-h-[520px]">
            <div>
              <TableIcon className="mx-auto mb-3 size-8 opacity-20" />
              The table appears here once your CSV is loaded.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
