"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

export type NavItem = { href: string; label: string }

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Primary header links. The current section is highlighted and marked with aria-current. */
export function NavLinks({ items, variant = "bar" }: { items: NavItem[]; variant?: "bar" | "menu" }) {
  const pathname = usePathname()
  return items.map((item) => {
    const active = isActive(pathname, item.href)
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "transition-colors",
          variant === "bar"
            ? "rounded-full px-3 py-1.5 text-[13px] hover:text-foreground"
            : "block rounded-lg px-3 py-2 text-sm hover:bg-accent",
          active
            ? variant === "bar"
              ? "bg-surface text-foreground"
              : "bg-accent text-foreground"
            : variant === "bar"
              ? "text-muted-foreground hover:bg-surface"
              : "text-muted-foreground",
        )}
      >
        {item.label}
      </Link>
    )
  })
}
