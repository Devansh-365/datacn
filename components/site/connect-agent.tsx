import { PlugsConnectedIcon } from "@phosphor-icons/react/ssr"
import { AgentLogos } from "@/components/site/agent-logos"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { AgentName } from "@/components/site/brand-logos"

// ── Main component ────────────────────────────────────────────────────────────

export function ConnectAgent({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-6", className)}>
      {/* Fanned logo tiles */}
      <AgentLogos />

      <Link
        href="/docs/mcp"
        className={cn(
          "inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5",
          "text-[14px] font-medium text-background",
          "transition-[opacity,transform] duration-150 ease-snappy hover:opacity-90",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "motion-safe:active:scale-[0.98]",
        )}
      >
        <PlugsConnectedIcon className="size-4" />
        Connect your agent
      </Link>

      {/* Subtle caption */}
      <p className="text-center text-[13px] text-muted-foreground">
        Works with <AgentName client="claude-code">Claude Code</AgentName>,{" "}
        <AgentName client="cursor">Cursor</AgentName>, <AgentName client="vscode">VS Code</AgentName>,{" "}
        <AgentName client="windsurf">Windsurf</AgentName> and any agent that speaks MCP.
      </p>
    </div>
  )
}
