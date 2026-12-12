"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRightIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"

export type ShowcaseItem = {
  slug: string
  name: string
  description: string
  preview: React.ReactNode
}

/** Lists the blocks on the left; the selected one renders live on the right. */
export function BlockShowcase({ items }: { items: ShowcaseItem[] }) {
  const [active, setActive] = React.useState(items[0]?.slug)
  const current = items.find((i) => i.slug === active) ?? items[0]

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div role="tablist" aria-label="Blocks" aria-orientation="vertical" className="flex flex-col gap-2">
        {items.map((item) => {
          const selected = item.slug === current.slug
          return (
            <button
              key={item.slug}
              type="button"
              role="tab"
              id={`block-tab-${item.slug}`}
              aria-selected={selected}
              aria-controls="block-panel"
              onClick={() => setActive(item.slug)}
              className={cn(
                "rounded-xl border p-4 text-left transition-[background-color,border-color] duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
                selected ? "border-foreground/15 bg-card" : "border-transparent hover:bg-card/60",
              )}
            >
              <span className={cn("block text-[15px]", selected ? "text-foreground" : "text-muted-foreground")}>
                {item.name}
              </span>
              <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">{item.description}</span>
            </button>
          )
        })}
        <Link
          href="/blocks"
          className="mt-2 inline-flex items-center gap-1.5 px-4 text-sm text-muted-foreground hover:text-foreground"
        >
          See every block with code <ArrowRightIcon className="size-3.5" />
        </Link>
      </div>

      <div
        id="block-panel"
        role="tabpanel"
        aria-labelledby={`block-tab-${current.slug}`}
        className="relative h-[560px] min-w-0 overflow-hidden rounded-2xl border bg-surface p-3 sm:p-4"
      >
        <div className="h-full overflow-hidden rounded-xl">{current.preview}</div>
      </div>
    </div>
  )
}
