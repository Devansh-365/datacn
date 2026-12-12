import { BrandLogo, type BrandKey } from "@/components/site/brand-logos"
import { cn } from "@/lib/utils"

const tiles: { brand: BrandKey; label: string }[] = [
  { brand: "cursor", label: "Cursor" },
  { brand: "vscode", label: "VS Code" },
  { brand: "claude", label: "Claude Code" },
  { brand: "openai", label: "Codex and ChatGPT" },
  { brand: "windsurf", label: "Windsurf" },
  { brand: "v0", label: "v0" },
]

// Fan rotation per tile in degrees, centre tiles on top
const ROTATIONS = [-9, -5, -2, 2, 5, 9]
const Z_INDEXES = [1, 2, 3, 3, 2, 1]

export function AgentLogos({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex items-end justify-center", className)}>
      {tiles.map((tile, i) => (
        <div key={tile.brand} style={{ transform: `rotate(${ROTATIONS[i]}deg)`, zIndex: Z_INDEXES[i] }} className="relative -mx-2">
          <div
            title={tile.label}
            className="flex size-[52px] items-center justify-center rounded-xl border border-border bg-surface-raised text-foreground shadow-[0_8px_18px_-8px_rgba(0,0,0,0.5)] transition-transform duration-200 ease-snappy motion-safe:hover:-translate-y-1.5"
          >
            <BrandLogo brand={tile.brand} className="size-6" />
          </div>
        </div>
      ))}
    </div>
  )
}
