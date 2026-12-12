"use client"

import { useState } from "react"
import { CopyButton } from "./copy-button"
import { installCommand } from "@/lib/site"
import { cn } from "@/lib/utils"

export function InstallCommand({ slug, className }: { slug: string; className?: string }) {
  const [mode, setMode] = useState<"namespace" | "url">("namespace")
  const cmd = installCommand(slug, mode)
  return (
    <div className={cn("overflow-hidden rounded-lg border bg-card", className)}>
      <div className="flex items-center gap-1 border-b px-2 py-1.5">
        {(["namespace", "url"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs transition-colors",
              mode === m ? "bg-surface-raised text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {m === "namespace" ? "CLI" : "URL"}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 px-4 py-3">
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[13px]">
          <span className="text-muted-foreground select-none">$ </span>
          {cmd}
        </code>
        <CopyButton value={cmd} label="Copy install command" event={{ name: "copy_install_command", slug }} />
      </div>
    </div>
  )
}
