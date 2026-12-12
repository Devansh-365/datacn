"use client"

import { CopyButton } from "./copy-button"
import { installCommand } from "@/lib/site"

export function HeroInstall() {
  const cmd = installCommand("json-viewer")
  return (
    <div className="inline-flex h-10 items-center gap-3 rounded-full border border-brand/40 bg-surface pl-4 pr-3 font-mono text-[13px]">
      <span className="text-muted-foreground select-none">$</span>
      <span className="hidden sm:inline">{cmd}</span>
      <span className="sm:hidden">shadcn add @datacn/json-viewer</span>
      <CopyButton value={cmd} label="Copy install command" event={{ name: "copy_install_command", slug: "json-viewer" }} />
    </div>
  )
}
