import { ListIcon } from "@phosphor-icons/react/ssr"
import { Logo } from "./logo"
import { ByGetAScraper } from "./by-getascraper"
import { ThemeToggle } from "./theme-toggle"
import { GithubIcon } from "./icons"
import { CommandMenuTrigger } from "./command-menu"
import { NavLinks, type NavItem } from "./nav-links"
import { site } from "@/lib/site"

const nav: NavItem[] = [
  { href: "/components", label: "Components" },
  { href: "/blocks", label: "Blocks" },
  { href: "/tools", label: "Tools" },
  { href: "/docs", label: "Docs" },
  { href: "/demo/scraper-dashboard", label: "Demo" },
]

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-xl">
      <div className="container-page flex h-14 items-center gap-6">
        <div className="flex items-center gap-3">
          <Logo />
          <span aria-hidden className="hidden h-4 w-px bg-border sm:block" />
          <ByGetAScraper className="hidden sm:inline-flex" />
        </div>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          <NavLinks items={nav} />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <CommandMenuTrigger />
          <a
            href={site.github}
            target="_blank"
            rel="noreferrer"
            aria-label="datacn on GitHub"
            className="hidden size-8 place-items-center rounded-full border bg-surface text-muted-foreground transition-colors hover:text-foreground sm:grid"
          >
            <GithubIcon className="size-4" />
          </a>
          <ThemeToggle className="hidden sm:inline-flex" />
          <details className="group relative md:hidden">
            <summary className="grid size-8 cursor-pointer list-none place-items-center rounded-full border bg-surface [&::-webkit-details-marker]:hidden">
              <ListIcon className="size-4" />
              <span className="sr-only">Open menu</span>
            </summary>
            <div className="absolute right-0 top-10 w-56 rounded-xl border bg-popover p-2 shadow-raised">
              <NavLinks items={nav} variant="menu" />
              <div className="mt-2 border-t px-3 pt-3">
                <ThemeToggle />
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  )
}
