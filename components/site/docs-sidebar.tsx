"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { categoryLabels, type Category, type ComponentMeta } from "@/content/types"
import { docsNav } from "@/content/docs"
import { cn } from "@/lib/utils"

const order: Category[] = ["viewers", "tables", "forms", "monitoring"]

export function DocsSidebar({ items }: { items: Pick<ComponentMeta, "slug" | "name" | "category" | "status">[] }) {
  const pathname = usePathname()
  const link = (href: string, label: string, soon?: boolean) => {
    const active = pathname === href
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors",
          active ? "bg-brand-soft text-brand-text" : "text-muted-foreground hover:text-foreground"
        )}
      >
        {label}
        {soon && <span className="text-[10px] uppercase tracking-wider text-faint">soon</span>}
      </Link>
    )
  }
  return (
    <nav aria-label="Docs" className="space-y-6 text-sm">
      <div>
        <p className="mb-1.5 px-2.5 text-xs font-medium text-foreground">Getting started</p>
        {docsNav.map((d) => link(d.slug ? `/docs/${d.slug}` : "/docs", d.title))}
      </div>
      <div>
        <p className="mb-1.5 px-2.5 text-xs font-medium text-foreground">Components</p>
        {link("/components", "All components")}
      </div>
      {order.map((cat) => (
        <div key={cat}>
          <p className="mb-1.5 px-2.5 text-xs font-medium text-foreground">{categoryLabels[cat]}</p>
          {items.filter((i) => i.category === cat).map((i) => link(`/components/${i.slug}`, i.name, i.status !== "live"))}
        </div>
      ))}
    </nav>
  )
}
