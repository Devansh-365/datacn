"use client"

import { useEffect, useMemo, useState } from "react"
import { DownloadSimpleIcon, SparkleIcon, XIcon } from "@phosphor-icons/react"
import { DatasetTable } from "@/registry/datacn/ui/dataset-table"
import { FileDrop, ToolButton, UploadButton } from "@/components/site/file-drop"
import { decodeShare } from "@/lib/share"
import { track } from "@/lib/track"

type Parsed = { ok: true; rows: Record<string, unknown>[] } | { ok: false; error: string } | null

function findArray(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value
  if (value && typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) {
      if (Array.isArray(v)) return v
    }
  }
  return null
}

function flattenRow(obj: Record<string, unknown>, prefix = ""): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === "object" && !Array.isArray(v)) {
      Object.assign(out, flattenRow(v as Record<string, unknown>, key))
    } else {
      out[key] = v
    }
  }
  return out
}

function parse(text: string, flatten: boolean): Parsed {
  if (!text.trim()) return null
  try {
    const json = JSON.parse(text)
    const arr = findArray(json)
    if (!arr) return { ok: false, error: "Expected a JSON array of objects (or an object containing one)." }
    const rows = arr.map((r) => {
      if (r && typeof r === "object" && !Array.isArray(r)) {
        return flatten ? flattenRow(r as Record<string, unknown>) : (r as Record<string, unknown>)
      }
      return { value: r }
    })
    return { ok: true, rows }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Invalid JSON" }
  }
}

export function JsonToCsvTool() {
  const [text, setText] = useState("")
  const [flatten, setFlatten] = useState(false)
  const parsed = useMemo(() => parse(text, flatten), [text, flatten])

  useEffect(() => {
    const hash = window.location.hash.slice(1)
    if (!hash) return
    void decodeShare(hash).then((t) => t && setText(t))
  }, [])

  const loadSample = async () => {
    const res = await fetch("/fixtures/dataset.json")
    setText(JSON.stringify(await res.json(), null, 2))
    track("tool_used", { tool: "json-to-csv", action: "sample" })
  }

  const size = new Blob([text]).size

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <FileDrop accept=".json,application/json" onText={(t) => setText(t)}>
        <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b p-2">
            <UploadButton accept=".json,application/json" onText={(t) => setText(t)} />
            <ToolButton onClick={loadSample}><SparkleIcon className="size-3.5" /> Sample</ToolButton>
            <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border bg-surface px-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground">
              <input
                type="checkbox"
                checked={flatten}
                onChange={(e) => setFlatten(e.target.checked)}
                className="accent-current"
              />
              Flatten nested
            </label>
            <ToolButton disabled={!text} onClick={() => setText("")}><XIcon className="size-3.5" /> Clear</ToolButton>
            <span className="ml-auto pr-1 text-xs text-muted-foreground tabular-nums">
              {size > 1024 ? `${(size / 1024).toFixed(1)} KB` : `${size} B`}
            </span>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            aria-label="JSON input"
            placeholder="Paste a JSON array here, drop a .json file, or load the sample dataset."
            className="min-h-[420px] flex-1 resize-none bg-transparent p-4 font-mono text-[12.5px] leading-relaxed outline-none placeholder:text-muted-foreground lg:min-h-[520px]"
          />
          {parsed && !parsed.ok && (
            <p role="alert" className="border-t bg-error/10 px-4 py-2 font-mono text-xs text-error">{parsed.error}</p>
          )}
        </div>
      </FileDrop>

      <div className="flex flex-col gap-2">
        {parsed?.ok ? (
          <DatasetTable
            data={parsed.rows}
            sortable
            filterable
            pagination={{ pageSize: 25 }}
            exportable
            exportFilename="converted"
            maxHeight={520}
          />
        ) : (
          <div className="grid min-h-[420px] flex-1 place-items-center rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground lg:min-h-[520px]">
            <div>
              <DownloadSimpleIcon className="mx-auto mb-3 size-8 opacity-20" />
              The table preview appears here once your JSON is valid.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
