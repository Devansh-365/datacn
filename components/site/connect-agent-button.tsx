import type { CSSProperties } from "react"
import { BrandLogo, type BrandKey } from "@/components/site/brand-logos"
import Link from "next/link"
import { cn } from "@/lib/utils"

// Center tile sits on top; tiles further out sit behind it.
const FAN: { brand: BrandKey; label: string }[] = [
  { brand: "cursor", label: "Cursor" },
  { brand: "vscode", label: "VS Code" },
  { brand: "claude", label: "Claude Code" },
  { brand: "openai", label: "Codex" },
  { brand: "windsurf", label: "Windsurf" },
]

function tileStyle(i: number): CSSProperties {
  const o = i - (FAN.length - 1) / 2 // -2..2
  const a = Math.abs(o)
  return {
    // rest: tucked behind the button's top edge in a shallow arc
    "--x0": `${o * 30}px`,
    "--y0": `${a * 3 - 7}px`,
    "--r0": `${o * 6}deg`,
    // hover: rise and spread
    "--x1": `${o * 40}px`,
    "--y1": `${-16 + a * 4}px`,
    "--r1": `${o * 10}deg`,
    // center tile leads, outer pairs follow
    "--d": `${a * 25}ms`,
    zIndex: 10 - a,
  } as CSSProperties
}

/** Links to the MCP setup page. Logo tiles peek over the button and fan out on hover or focus. */
export function ConnectAgentButton({ href = "/docs/mcp", className }: { href?: string; className?: string }) {
  return (
    <div className={cn("agent-fan relative inline-flex pt-5", className)}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 flex h-10 justify-center">
        {FAN.map((t, i) => (
          <span
            key={t.brand}
            title={t.label}
            style={tileStyle(i)}
            className="agent-fan__tile absolute top-0 grid size-9 place-items-center rounded-[10px] border border-border bg-surface-raised text-foreground shadow-[0_6px_14px_-6px_rgba(0,0,0,0.45)]"
          >
            <BrandLogo brand={t.brand} className="size-[18px]" />
          </span>
        ))}
      </div>
      <Link
        href={href}
        className={cn(
          "relative z-20 inline-flex h-11 items-center rounded-full border border-border bg-surface-raised px-6",
          "text-[15px] font-medium text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
          "transition-[background-color,border-color,transform] duration-150 ease-snappy",
          "hover:border-foreground/20 motion-safe:active:scale-[0.98]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        Connect your agent
      </Link>
    </div>
  )
}
