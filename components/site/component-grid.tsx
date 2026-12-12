"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowUpRightIcon } from "@phosphor-icons/react"
import { CardPreview } from "./card-preview"
import { categoryLabels, type Category, type ComponentMeta } from "@/content/types"
import { cn } from "@/lib/utils"

type Filter = "all" | Exclude<Category, "adapters">

const filters: Filter[] = ["all", "viewers", "tables", "forms", "monitoring"]

export function ComponentGrid({ items }: { items: ComponentMeta[] }) {
  const [filter, setFilter] = useState<Filter>("all")
  const shown = items.filter((c) => filter === "all" || c.category === filter)

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Filter components" className="flex flex-wrap gap-1.5">
        {filters.map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-[13px] transition-[color,background-color,border-color] duration-150",
              filter === f
                ? "border-transparent bg-brand-soft text-brand-text"
                : "border-border/60 bg-surface text-muted-foreground hover:border-border hover:text-foreground"
            )}
          >
            {f === "all" ? "All" : categoryLabels[f]}
            <span className="ml-1.5 opacity-60">
              {f === "all" ? items.length : items.filter((c) => c.category === f).length}
            </span>
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => (
          <ComponentCard key={c.slug} item={c} />
        ))}
      </div>
    </div>
  )
}

export function ComponentCard({ item }: { item: ComponentMeta }) {
  const live = item.status === "live"
  return (
    <Link
      href={`/components/${item.slug}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-[border-color] duration-150 hover:border-foreground/20"
    >
      <div className="relative h-40 overflow-hidden border-b bg-background/60">
        <div className="absolute inset-x-4 top-4 bottom-0 overflow-hidden rounded-t-md border border-b-0 bg-card">
          <CardPreview slug={item.slug} />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-center gap-2">
          <h3 className="text-[15px]">{item.name}</h3>
          {live ? (
            <span className="rounded-full bg-success/15 px-2 py-0.5 text-[11px] text-success">Live</span>
          ) : (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">Soon</span>
          )}
          <ArrowUpRightIcon className="ml-auto size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
        <p className="text-[13px] leading-relaxed text-muted-foreground">{item.description}</p>
        <span className="mt-auto pt-2 text-[11px] uppercase tracking-wider text-faint">{categoryLabels[item.category]}</span>
      </div>
    </Link>
  )
}
