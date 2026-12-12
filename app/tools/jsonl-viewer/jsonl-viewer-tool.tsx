"use client"

import { useMemo, useState } from "react"
import { SparkleIcon, TextAlignLeftIcon, XIcon } from "@phosphor-icons/react"
import { DatasetTable } from "@/registry/datacn/ui/dataset-table"
import { FileDrop, ToolButton, UploadButton } from "@/components/site/file-drop"
import { track } from "@/lib/track"

interface ParseResult {
  rows: Record<string, unknown>[]
  errors: { line: number; message: string }[]
}

function parseJsonl(text: string): ParseResult {
  const rows: Record<string, unknown>[] = []
  const errors: { line: number; message: string }[] = []
  if (!text.trim()) return { rows, errors }
  const lines = text.split("\n")
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    try {
      const parsed = JSON.parse(line)
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        rows.push(parsed as Record<string, unknown>)
      } else {
        rows.push({ value: parsed })
      }
    } catch (e) {
      errors.push({
        line: i + 1,
        message: e instanceof Error ? e.message : "Parse error",
      })
    }
  }
  return { rows, errors }
}

export function JsonlViewerTool() {
  const [text, setText] = useState("")
  const { rows, errors } = useMemo(() => parseJsonl(text), [text])

  const loadSample = async () => {
    const res = await fetch("/fixtures/dataset.jsonl")
    setText(await res.text())
    track("tool_used", { tool: "jsonl-viewer", action: "sample" })
  }

  const size = new Blob([text]).size

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <FileDrop accept=".jsonl,.ndjson,application/x-ndjson" onText={(t) => setText(t)}>
        <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b p-2">
            <UploadButton accept=".jsonl,.ndjson" onText={(t) => setText(t)} />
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
            aria-label="JSONL input"
            placeholder="Paste JSON Lines here, drop a .jsonl file, or load the sample dataset."
            className="min-h-[420px] flex-1 resize-none bg-transparent p-4 font-mono text-[12.5px] leading-relaxed outline-none placeholder:text-muted-foreground lg:min-h-[520px]"
          />
        </div>
      </FileDrop>

      <div className="flex flex-col gap-2">
        {errors.length > 0 && (
          <div role="alert" className="rounded-lg border bg-error/10 p-3 text-xs text-error">
            <p className="mb-1 font-semibold">{errors.length} {errors.length === 1 ? "line" : "lines"} failed to parse:</p>
            <ul className="space-y-0.5 font-mono">
              {errors.slice(0, 10).map((e) => (
                <li key={e.line}>Line {e.line}: {e.message}</li>
              ))}
              {errors.length > 10 && <li>…and {errors.length - 10} more</li>}
            </ul>
          </div>
        )}
        {rows.length > 0 ? (
          <>
            <p className="text-[13px] text-muted-foreground tabular-nums" aria-live="polite">
              {rows.length.toLocaleString()} {rows.length === 1 ? "row" : "rows"} parsed
              {errors.length > 0 && `, ${errors.length} error${errors.length === 1 ? "" : "s"}`}
            </p>
            <DatasetTable
              data={rows}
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
              <TextAlignLeftIcon className="mx-auto mb-3 size-8 opacity-20" />
              The table appears here once your JSONL is loaded.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
