"use client"

import { useState } from "react"
import { CopyButton } from "./copy-button"
import { cn } from "@/lib/utils"

export function PreviewTabs({
  preview,
  files,
}: {
  preview: React.ReactNode
  files: { name: string; html: string; source: string }[]
}) {
  const [tab, setTab] = useState<"preview" | "code">("preview")

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-background">
      {/* Toolbar */}
      <div className="flex h-10 items-center border-b border-border/60 bg-card px-3">
        <div
          role="tablist"
          aria-label="Preview or code"
          className="flex items-center gap-0.5 rounded-md border border-border/60 bg-control p-0.5"
        >
          {(["preview", "code"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "h-7 rounded-sm px-3 text-[12px] font-medium transition-[color,background-color,box-shadow] duration-150 select-none",
                tab === t
                  ? "bg-surface-raised text-foreground shadow-[0_0_0_1px_var(--border)]"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t === "preview" ? "Preview" : "Code"}
            </button>
          ))}
        </div>
      </div>

      {/* Preview pane */}
      {tab === "preview" && (
        <div
          role="tabpanel"
          className="flex min-h-[320px] items-center justify-center bg-background p-4 sm:p-8"
          style={{
            backgroundImage:
              "radial-gradient(circle, var(--border) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        >
          <div className="w-full min-w-0">{preview}</div>
        </div>
      )}

      {/* Code pane */}
      {tab === "code" && (
        <div role="tabpanel" className="divide-y divide-border/60">
          {files.map((f) => (
            <div key={f.name}>
              <div className="flex h-9 items-center justify-between border-b border-border/60 bg-card px-3">
                <span className="font-mono text-[11px] text-muted-foreground">
                  {f.name}
                </span>
                <CopyButton
                  value={f.source}
                  label={`Copy ${f.name}`}
                  event={{ name: "copy_code" }}
                >
                  Copy
                </CopyButton>
              </div>
              <div
                className="max-h-[560px] overflow-auto bg-background p-4 text-[12px] leading-5 [&_pre]:font-mono"
                dangerouslySetInnerHTML={{ __html: f.html }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
