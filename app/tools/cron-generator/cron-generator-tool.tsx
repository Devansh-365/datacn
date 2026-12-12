"use client"

import { useEffect, useState } from "react"
import { CheckIcon, CopyIcon, LinkIcon } from "@phosphor-icons/react"
import { toast } from "sonner"
import { CronBuilder } from "@/registry/datacn/ui/cron-builder"
import { ToolButton } from "@/components/site/file-drop"
import { decodeShare, encodeShare } from "@/lib/share"
import { track } from "@/lib/track"

const REFERENCE_ROWS: Array<{ expr: string; description: string }> = [
  { expr: "* * * * *",   description: "Every minute" },
  { expr: "0 * * * *",   description: "Every hour, on the hour" },
  { expr: "0 0 * * *",   description: "Daily at midnight" },
  { expr: "0 9 * * *",   description: "Daily at 9 AM" },
  { expr: "0 9 * * 1-5", description: "Weekdays at 9 AM" },
  { expr: "0 9 * * 1",   description: "Every Monday at 9 AM" },
  { expr: "0 0 1 * *",   description: "First of every month at midnight" },
  { expr: "0 0 1 1 *",   description: "1 January at midnight (yearly)" },
  { expr: "*/15 * * * *", description: "Every 15 minutes" },
  { expr: "0 0,12 * * *", description: "Twice a day: midnight and noon" },
]

export function CronGeneratorTool() {
  const [expression, setExpression] = useState("0 9 * * 1-5")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const hash = window.location.hash.slice(1)
    if (!hash) return
    void decodeShare(hash).then((t) => t && setExpression(t))
  }, [])

  const copyExpression = async () => {
    try {
      await navigator.clipboard.writeText(expression)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
      track("tool_used", { tool: "cron-generator", action: "copy" })
    } catch {
      toast.error("Could not access clipboard.")
    }
  }

  const shareLink = async () => {
    const encoded = await encodeShare(expression)
    if (!encoded) {
      toast.error("Expression too long to share via URL.")
      return
    }
    const url = `${window.location.origin}${window.location.pathname}#${encoded}`
    history.replaceState(null, "", `#${encoded}`)
    await navigator.clipboard.writeText(url)
    toast.success("Share link copied. The expression lives in the URL, not on a server.")
    track("tool_used", { tool: "cron-generator", action: "share" })
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Builder */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <ToolButton onClick={copyExpression}>
            {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
            {copied ? "Copied" : "Copy expression"}
          </ToolButton>
          <ToolButton onClick={shareLink}>
            <LinkIcon className="size-3.5" /> Copy share link
          </ToolButton>
        </div>
        <CronBuilder
          value={expression}
          onChange={setExpression}
          showNextRuns={5}
        />
      </div>

      {/* Reference table */}
      <section>
        <h2 className="mb-3 text-lg font-display">Common expressions</h2>
        <div className="overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30 text-left text-xs text-muted-foreground">
                <th className="px-4 py-2 font-medium">Expression</th>
                <th className="px-4 py-2 font-medium">Meaning</th>
                <th className="sr-only">Use</th>
              </tr>
            </thead>
            <tbody>
              {REFERENCE_ROWS.map((row, i) => (
                <tr key={row.expr} className="border-b last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-2.5 font-mono text-[12.5px] text-brand-text">
                    {row.expr}
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{row.description}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setExpression(row.expr)}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      Use
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
