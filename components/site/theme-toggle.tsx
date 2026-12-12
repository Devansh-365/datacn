"use client"

import { MoonIcon, SunIcon } from "@phosphor-icons/react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"
import { cn } from "@/lib/utils"

const subscribe = () => () => {}

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(subscribe, () => true, () => false)
  const current = mounted ? resolvedTheme : "dark"

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className={cn("inline-flex items-center gap-0.5 rounded-full border bg-surface p-0.5", className)}
    >
      {(["dark", "light"] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={current === t}
          aria-label={t === "dark" ? "Dark theme" : "Light theme"}
          onClick={() => setTheme(t)}
          className={cn(
            "grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground",
            current === t && "bg-surface-raised text-foreground"
          )}
        >
          {t === "dark" ? <MoonIcon className="size-3.5" /> : <SunIcon className="size-3.5" />}
        </button>
      ))}
    </div>
  )
}
