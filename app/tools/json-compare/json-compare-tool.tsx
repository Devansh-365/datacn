"use client"

import { useEffect, useMemo, useState, useDeferredValue } from "react"
import { ArrowsLeftRightIcon, DownloadSimpleIcon, LinkIcon, SparkleIcon, XIcon } from "@phosphor-icons/react"
import { toast } from "sonner"
import { DatasetDiff } from "@/registry/datacn/ui/dataset-diff"
import { FileDrop, ToolButton, UploadButton, download } from "@/components/site/file-drop"
import { decodeShare, encodeShare } from "@/lib/share"
import { track } from "@/lib/track"

type Parsed = { ok: true; value: unknown } | { ok: false; error: string } | null

function parse(text: string): Parsed {
  if (!text.trim()) return null
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Invalid JSON" }
  }
}

function JsonInput({
  label,
  value,
  onChange,
  accept,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  accept: string
}) {
  const parsed = parse(value)
  return (
    <FileDrop accept={accept} onText={(t) => onChange(t)}>
      <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b p-2">
          <span className="px-1 text-[13px] font-medium text-muted-foreground">{label}</span>
          <UploadButton accept={accept} onText={(t) => onChange(t)} />
          <ToolButton disabled={!value} onClick={() => onChange("")}>
            <XIcon className="size-3.5" /> Clear
          </ToolButton>
          <span className="ml-auto pr-1 text-xs text-muted-foreground tabular-nums">
            {value ? `${new Blob([value]).size > 1024 ? (new Blob([value]).size / 1024).toFixed(1) + " KB" : new Blob([value]).size + " B"}` : ""}
          </span>
        </div>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          aria-label={`${label} JSON input`}
          placeholder={`Paste ${label.toLowerCase()} JSON here, or drop a .json file.`}
          className="min-h-[220px] flex-1 resize-none bg-transparent p-4 font-mono text-[12.5px] leading-relaxed outline-none placeholder:text-muted-foreground"
        />
        {parsed && !parsed.ok && (
          <p role="alert" className="border-t bg-error/10 px-4 py-2 font-mono text-xs text-error">
            {parsed.error}
          </p>
        )}
      </div>
    </FileDrop>
  )
}

export function JsonCompareTool() {
  const [left, setLeft] = useState("")
  const [right, setRight] = useState("")
  const dLeft = useDeferredValue(left)
  const dRight = useDeferredValue(right)

  const parsedLeft = useMemo(() => parse(dLeft), [dLeft])
  const parsedRight = useMemo(() => parse(dRight), [dRight])
  const bothValid = parsedLeft?.ok === true && parsedRight?.ok === true

  // Load shared state from URL hash
  useEffect(() => {
    const hash = window.location.hash.slice(1)
    if (!hash) return
    void decodeShare(hash).then((t) => {
      if (!t) return
      try {
        const { a, b } = JSON.parse(t) as { a: string; b: string }
        if (a) setLeft(a)
        if (b) setRight(b)
      } catch {
        // not a share link with two panels
      }
    })
  }, [])

  const loadSample = async () => {
    const [v1, v2] = await Promise.all([
      fetch("/fixtures/diff-product-v1.json").then((r) => r.json()),
      fetch("/fixtures/diff-product-v2.json").then((r) => r.json()),
    ])
    setLeft(JSON.stringify(v1, null, 2))
    setRight(JSON.stringify(v2, null, 2))
    track("tool_used", { tool: "json-compare", action: "sample" })
  }

  const swap = () => {
    setLeft(right)
    setRight(left)
  }

  const downloadReport = () => {
    if (!bothValid) return
    const leftVal = (parsedLeft as { ok: true; value: unknown }).value
    const rightVal = (parsedRight as { ok: true; value: unknown }).value
    const report = {
      generatedAt: new Date().toISOString(),
      tool: "datacn JSON Compare",
      original: leftVal,
      modified: rightVal,
    }
    download(JSON.stringify(report, null, 2), "diff-report.json")
    track("tool_used", { tool: "json-compare", action: "download" })
  }

  const share = async () => {
    const payload = JSON.stringify({ a: left, b: right })
    const encoded = await encodeShare(payload)
    if (!encoded) {
      toast.error("Share links work when both inputs together are under 10 KB")
      return
    }
    history.replaceState(null, "", `#${encoded}`)
    await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#${encoded}`)
    toast.success("Share link copied. The data lives in the link, not on a server.")
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Input row */}
      <div className="grid gap-3 lg:grid-cols-[1fr_auto_1fr]">
        <JsonInput label="Original" value={left} onChange={setLeft} accept=".json,application/json" />
        <div className="flex flex-row items-center justify-center gap-2 lg:flex-col">
          <ToolButton onClick={loadSample}><SparkleIcon className="size-3.5" /> Sample</ToolButton>
          <ToolButton onClick={swap} disabled={!left && !right}>
            <ArrowsLeftRightIcon className="size-3.5" /> Swap
          </ToolButton>
        </div>
        <JsonInput label="Modified" value={right} onChange={setRight} accept=".json,application/json" />
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap items-center gap-2">
        <ToolButton disabled={!bothValid} onClick={downloadReport}>
          <DownloadSimpleIcon className="size-3.5" /> Download diff report
        </ToolButton>
        <ToolButton disabled={!bothValid} onClick={share}>
          <LinkIcon className="size-3.5" /> Copy share link
        </ToolButton>
      </div>

      {/* Diff output */}
      {bothValid ? (
        <DatasetDiff
          original={(parsedLeft as { ok: true; value: unknown }).value}
          modified={(parsedRight as { ok: true; value: unknown }).value}
          maxHeight={560}
        />
      ) : (
        <div className="grid min-h-[280px] place-items-center rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
          Paste valid JSON in both panels to see the diff.
        </div>
      )}
    </div>
  )
}
