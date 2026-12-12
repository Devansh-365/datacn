"use client"

import { useEffect, useMemo, useRef, useState, useDeferredValue } from "react"
import { ArrowsInIcon, DownloadSimpleIcon, LinkIcon, SparkleIcon, TextAlignJustifyIcon, XIcon } from "@phosphor-icons/react"
import { toast } from "sonner"
import { JsonViewer } from "@/registry/datacn/ui/json-viewer"
import { FileDrop, ToolButton, UploadButton, download } from "@/components/site/file-drop"
import { decodeShare, encodeShare } from "@/lib/share"
import { track } from "@/lib/track"

type Parsed = { ok: true; value: unknown } | { ok: false; error: string } | null

const WORKER_THRESHOLD = 500_000

function parseSync(text: string): Parsed {
  if (!text.trim()) return null
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Invalid JSON" }
  }
}

export function JsonViewerTool() {
  const [text, setText] = useState("")
  const deferred = useDeferredValue(text)

  // Last worker result, keyed by the input it parsed. A key that differs from the
  // current input means a parse is still running.
  const [workerResult, setWorkerResult] = useState<{ input: string; parsed: Parsed } | null>(null)
  const workerRef = useRef<Worker | null>(null)

  // For small inputs, parse synchronously (deferred). For large, use worker.
  const syncParsed = useMemo(
    () => (deferred.length <= WORKER_THRESHOLD ? parseSync(deferred) : null),
    [deferred],
  )

  useEffect(() => {
    if (deferred.length <= WORKER_THRESHOLD) {
      // Cancel any pending worker parse when input becomes small again
      if (workerRef.current) {
        workerRef.current.terminate()
        workerRef.current = null
      }
      return
    }

    // Large input: parse off the main thread
    if (workerRef.current) {
      workerRef.current.terminate()
    }

    const worker = new Worker(new URL("./parse.worker.ts", import.meta.url))
    workerRef.current = worker

    worker.onmessage = (e: MessageEvent<Parsed>) => {
      setWorkerResult({ input: deferred, parsed: e.data })
      worker.terminate()
      if (workerRef.current === worker) workerRef.current = null
    }

    worker.onerror = () => {
      setWorkerResult({ input: deferred, parsed: { ok: false, error: "Worker error during parse" } })
      worker.terminate()
      if (workerRef.current === worker) workerRef.current = null
    }

    worker.postMessage({ text: deferred })

    return () => {
      worker.terminate()
      if (workerRef.current === worker) workerRef.current = null
    }
  }, [deferred])

  const parsed: Parsed | "parsing" =
    deferred.length > WORKER_THRESHOLD
      ? workerResult?.input === deferred
        ? workerResult.parsed
        : "parsing"
      : syncParsed

  useEffect(() => {
    const hash = window.location.hash.slice(1)
    if (!hash) return
    void decodeShare(hash).then((t) => t && setText(t))
  }, [])

  const loadSample = async () => {
    const res = await fetch("/fixtures/apify-run.json")
    setText(JSON.stringify(await res.json(), null, 2))
    track("tool_used", { tool: "json-viewer", action: "sample" })
  }

  const share = async () => {
    const encoded = await encodeShare(text)
    if (!encoded) {
      toast.error("Share links work for JSON under 10 KB")
      return
    }
    const url = `${window.location.origin}${window.location.pathname}#${encoded}`
    history.replaceState(null, "", `#${encoded}`)
    await navigator.clipboard.writeText(url)
    toast.success("Share link copied. The data lives in the link, not on a server.")
  }

  const valid = parsed !== "parsing" && parsed?.ok === true
  const isParsing = parsed === "parsing"
  const size = new Blob([text]).size

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <FileDrop accept=".json,application/json" onText={(t) => setText(t)}>
        <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b p-2">
            <UploadButton accept=".json,application/json" onText={(t) => setText(t)} />
            <ToolButton onClick={loadSample}><SparkleIcon className="size-3.5" /> Sample</ToolButton>
            <ToolButton disabled={!valid} onClick={() => valid && setText(JSON.stringify((parsed as { ok: true; value: unknown }).value, null, 2))}>
              <TextAlignJustifyIcon className="size-3.5" /> Format
            </ToolButton>
            <ToolButton disabled={!valid} onClick={() => valid && setText(JSON.stringify((parsed as { ok: true; value: unknown }).value))}>
              <ArrowsInIcon className="size-3.5" /> Minify
            </ToolButton>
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
            placeholder="Paste JSON here, drop a .json file, or load the sample scraper run."
            className="min-h-[420px] flex-1 resize-none bg-transparent p-4 font-mono text-[12.5px] leading-relaxed outline-none placeholder:text-muted-foreground lg:min-h-[560px]"
          />
          {parsed !== "parsing" && parsed && !parsed.ok && (
            <p role="alert" className="border-t bg-error/10 px-4 py-2 font-mono text-xs text-error">{parsed.error}</p>
          )}
        </div>
      </FileDrop>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <ToolButton
            disabled={!valid}
            onClick={() => valid && download(JSON.stringify((parsed as { ok: true; value: unknown }).value, null, 2), "formatted.json")}
          >
            <DownloadSimpleIcon className="size-3.5" /> Download formatted
          </ToolButton>
          <ToolButton disabled={!valid} onClick={share}><LinkIcon className="size-3.5" /> Copy share link</ToolButton>
        </div>
        {isParsing ? (
          <div
            aria-live="polite"
            aria-label="Parsing JSON"
            className="grid min-h-[420px] flex-1 place-items-center rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground lg:min-h-[560px]"
          >
            Parsing...
          </div>
        ) : valid ? (
          <JsonViewer data={(parsed as { ok: true; value: unknown }).value} maxHeight={560} label="Parsed JSON" />
        ) : (
          <div className="grid min-h-[420px] flex-1 place-items-center rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground lg:min-h-[560px]">
            The tree appears here as soon as the JSON is valid.
          </div>
        )}
      </div>
    </div>
  )
}
