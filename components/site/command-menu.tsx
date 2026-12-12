"use client"

import * as React from "react"
import { useRouter, usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import {
  MagnifyingGlassIcon,
  CubeIcon,
  SquaresFourIcon,
  WrenchIcon,
  BookOpenIcon,
  HouseIcon,
  CopyIcon,
  SunIcon,
  MoonIcon,
  ArrowSquareOutIcon,
  ClockClockwiseIcon,
  ChartLineUpIcon,
  PlugsConnectedIcon,
} from "@phosphor-icons/react"
import { toast } from "sonner"
import { cn } from "cn"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import { liveComponents } from "@/content/components"
import { blocks } from "@/content/blocks"
import { tools, isToolLive } from "@/content/tools"
import { docsNav } from "@/content/docs"
import { site, installCommand } from "@/lib/site"
import { categoryLabels } from "@/content/types"

// ── Recent selections ────────────────────────────────────────────────────────

type RecentItem = { id: string; label: string; href: string }

const RECENT_KEY = "datacn:cmd:recent"
const MAX_RECENT = 3

function getRecent(): RecentItem[] {
  if (typeof window === "undefined") return []
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as RecentItem[]
  } catch {
    return []
  }
}

function pushRecent(item: RecentItem): void {
  const prev = getRecent().filter((r) => r.id !== item.id)
  prev.unshift(item)
  localStorage.setItem(RECENT_KEY, JSON.stringify(prev.slice(0, MAX_RECENT)))
}

// ── Global open helper ────────────────────────────────────────────────────────

export function openCommandMenu(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("datacn:cmd:open"))
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof Element)) return false
  const tag = target.tagName.toLowerCase()
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.getAttribute("contenteditable") === "true" ||
    target.getAttribute("contenteditable") === ""
  )
}

// ── Trigger button (goes in header) ──────────────────────────────────────────

function subscribeNever() {
  return () => {}
}

function detectMac() {
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform ?? navigator.userAgent)
}

export function CommandMenuTrigger({ className }: { className?: string }) {
  const isMac = React.useSyncExternalStore(subscribeNever, detectMac, () => true)

  return (
    <>
      {/* Desktop: search-looking button with keyboard hint */}
      <button
        type="button"
        onClick={openCommandMenu}
        aria-label="Open command menu"
        className={cn(
          "hidden h-8 items-center gap-2 rounded-full border border-border/60 bg-control pl-3 pr-1.5 text-[13px] text-muted-foreground lg:w-56",
          "transition-[color,background-color,border-color,opacity,transform] duration-150",
          "hover:border-border hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
          "motion-safe:active:scale-[0.98]",
          "md:flex",
          className
        )}
      >
        <MagnifyingGlassIcon className="size-3.5 shrink-0" />
        <span>Search…</span>
        <kbd className="ml-auto hidden rounded-full border border-border/60 bg-background px-1.5 py-px font-mono text-[10px] text-faint lg:inline">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>

      {/* Mobile: icon-only button */}
      <button
        type="button"
        onClick={openCommandMenu}
        aria-label="Search"
        className={cn(
          "grid size-8 place-items-center rounded-full border border-border/60 bg-control text-muted-foreground",
          "transition-[color,background-color,border-color] duration-150",
          "hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
          "md:hidden",
          className
        )}
      >
        <MagnifyingGlassIcon className="size-4" />
      </button>
    </>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export function CommandMenu() {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [recent, setRecent] = React.useState<RecentItem[]>([])
  const router = useRouter()
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()

  // Refresh recents each time the menu opens (state adjusted during render)
  const [prevOpen, setPrevOpen] = React.useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) setRecent(getRecent())
  }

  // Listen for the custom open event (from trigger button or other callers)
  React.useEffect(() => {
    const toggle = () => setOpen((prev) => !prev)
    window.addEventListener("datacn:cmd:open", toggle)
    return () => window.removeEventListener("datacn:cmd:open", toggle)
  }, [])

  // Keyboard: Cmd+K / Ctrl+K, and "/" when focus is not in a field
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setOpen((prev) => !prev)
        return
      }
      if (e.key === "/" && !isEditableTarget(e.target)) {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])

  function navigate(href: string, item: RecentItem) {
    pushRecent(item)
    setOpen(false)
    setQuery("")
    router.push(href)
  }

  function copyText(text: string) {
    navigator.clipboard.writeText(text).catch(() => {})
    toast.success("Copied to clipboard")
    setOpen(false)
    setQuery("")
  }

  function close() {
    setOpen(false)
    setQuery("")
  }

  // Detect current component slug for the "Copy install command" action
  const componentSlugMatch = pathname?.match(/^\/components\/([^/]+)$/)
  const currentComponentSlug = componentSlugMatch?.[1] ?? null

  const liveComps = React.useMemo(() => liveComponents(), [])
  const liveTools = React.useMemo(() => tools.filter(isToolLive), [])

  return (
    <CommandDialog
      open={open}
      onOpenChange={(v) => { setOpen(v); if (!v) setQuery("") }}
      title="Search datacn"
      description="Search components, blocks, tools, docs and pages, or run actions."
    >
      <Command>
      <CommandInput
        placeholder="Search components, docs, tools..."
        value={query}
        onValueChange={setQuery}
        autoFocus
      />

      <CommandList>
        <CommandEmpty>
          <div className="flex flex-col items-center gap-2 py-8">
            <MagnifyingGlassIcon weight="duotone" className="size-8 text-faint" />
            <p className="text-[13px] text-muted-foreground">
              No results for{" "}
              <span className="font-medium text-foreground">
                &ldquo;{query}&rdquo;
              </span>
            </p>
            <p className="text-[12px] text-faint">
              Try a component name, category, or action
            </p>
          </div>
        </CommandEmpty>

        {/* Recent selections — only when query is empty */}
        {!query && recent.length > 0 && (
          <CommandGroup heading="Recent">
            {recent.map((item) => (
              <CommandItem
                key={item.id}
                value={item.id}
                keywords={[item.label]}
                onSelect={() => navigate(item.href, item)}
              >
                <ClockClockwiseIcon className="size-4 text-muted-foreground" />
                <span>{item.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Components */}
        <CommandGroup heading="Components">
          {liveComps.map((comp) => (
            <CommandItem
              key={comp.slug}
              value={`component:${comp.slug}`}
              keywords={[comp.name, comp.description, comp.category, categoryLabels[comp.category]]}
              onSelect={() =>
                navigate(`/components/${comp.slug}`, {
                  id: `component:${comp.slug}`,
                  label: comp.name,
                  href: `/components/${comp.slug}`,
                })
              }
            >
              <CubeIcon className="size-4 text-muted-foreground" />
              <span>{comp.name}</span>
              <CommandShortcut>{categoryLabels[comp.category]}</CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>

        {/* Blocks */}
        <CommandGroup heading="Blocks">
          {blocks.map((block) => (
            <CommandItem
              key={block.slug}
              value={`block:${block.slug}`}
              keywords={[block.name, block.description]}
              onSelect={() =>
                navigate(`/blocks/${block.slug}`, {
                  id: `block:${block.slug}`,
                  label: block.name,
                  href: `/blocks/${block.slug}`,
                })
              }
            >
              <SquaresFourIcon className="size-4 text-muted-foreground" />
              <span>{block.name}</span>
              <CommandShortcut>Block</CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>

        {/* Free tools */}
        {liveTools.length > 0 && (
          <CommandGroup heading="Free tools">
            {liveTools.map((tool) => (
              <CommandItem
                key={tool.slug}
                value={`tool:${tool.slug}`}
                keywords={[tool.name, tool.description]}
                onSelect={() =>
                  navigate(`/tools/${tool.slug}`, {
                    id: `tool:${tool.slug}`,
                    label: tool.name,
                    href: `/tools/${tool.slug}`,
                  })
                }
              >
                <WrenchIcon className="size-4 text-muted-foreground" />
                <span>{tool.name}</span>
                <CommandShortcut>Tool</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Docs */}
        <CommandGroup heading="Docs">
          {docsNav.map((doc) => {
            const href = `/docs${doc.slug ? `/${doc.slug}` : ""}`
            return (
              <CommandItem
                key={`doc:${doc.slug || "intro"}`}
                value={`doc:${doc.slug || "intro"}`}
                keywords={[doc.title, "docs", "documentation", "guide"]}
                onSelect={() =>
                  navigate(href, {
                    id: `doc:${doc.slug || "intro"}`,
                    label: doc.title,
                    href,
                  })
                }
              >
                <BookOpenIcon className="size-4 text-muted-foreground" />
                <span>{doc.title}</span>
                <CommandShortcut>Docs</CommandShortcut>
              </CommandItem>
            )
          })}
        </CommandGroup>

        {/* Pages */}
        <CommandGroup heading="Pages">
          <CommandItem
            value="page:home"
            keywords={["home", "landing", "index"]}
            onSelect={() =>
              navigate("/", { id: "page:home", label: "Home", href: "/" })
            }
          >
            <HouseIcon className="size-4 text-muted-foreground" />
            <span>Home</span>
          </CommandItem>
          <CommandItem
            value="page:connect-agent"
            keywords={["mcp", "connect", "agent", "claude", "cursor", "windsurf", "vscode", "server"]}
            onSelect={() =>
              navigate("/docs/mcp", {
                id: "page:connect-agent",
                label: "Connect your agent",
                href: "/docs/mcp",
              })
            }
          >
            <PlugsConnectedIcon className="size-4 text-muted-foreground" />
            <span>Connect your agent</span>
            <CommandShortcut>MCP</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="page:demo"
            keywords={["demo", "dashboard", "scraper", "example"]}
            onSelect={() =>
              navigate("/demo/scraper-dashboard", {
                id: "page:demo",
                label: "Demo Dashboard",
                href: "/demo/scraper-dashboard",
              })
            }
          >
            <ChartLineUpIcon className="size-4 text-muted-foreground" />
            <span>Demo Dashboard</span>
            <CommandShortcut>Demo</CommandShortcut>
          </CommandItem>
        </CommandGroup>

        {/* Actions */}
        <CommandGroup heading="Actions">
          {currentComponentSlug && (
            <CommandItem
              value="action:copy-install"
              keywords={["install", "copy", "shadcn", "npx", "command", "cli"]}
              onSelect={() => copyText(installCommand(currentComponentSlug))}
            >
              <CopyIcon className="size-4 text-muted-foreground" />
              <span>Copy install command</span>
              <CommandShortcut className="font-mono">
                @datacn/{currentComponentSlug}
              </CommandShortcut>
            </CommandItem>
          )}
          <CommandItem
            value="action:copy-llms"
            keywords={["llms", "ai", "copy", "url", "agents", "llms.txt"]}
            onSelect={() => copyText(`${site.url}/llms.txt`)}
          >
            <CopyIcon className="size-4 text-muted-foreground" />
            <span>Copy llms.txt URL</span>
          </CommandItem>
          <CommandItem
            value="action:toggle-theme"
            keywords={["dark", "light", "mode", "theme", "toggle"]}
            onSelect={() => {
              setTheme(theme === "dark" ? "light" : "dark")
              close()
            }}
          >
            {theme === "dark" ? (
              <SunIcon className="size-4 text-muted-foreground" />
            ) : (
              <MoonIcon className="size-4 text-muted-foreground" />
            )}
            <span>Toggle theme</span>
            <CommandShortcut>
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </CommandShortcut>
          </CommandItem>
          <CommandItem
            value="action:github"
            keywords={["github", "source", "repo", "code", "open"]}
            onSelect={() => {
              window.open(site.github, "_blank", "noopener,noreferrer")
              close()
            }}
          >
            <ArrowSquareOutIcon className="size-4 text-muted-foreground" />
            <span>Open GitHub</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>

      {/* Footer: keyboard hints */}
      <div
        aria-hidden="true"
        className="flex h-9 items-center gap-4 border-t border-border/60 px-3"
      >
        <span className="flex items-center gap-1 text-[11px] text-faint">
          <kbd className="inline-flex items-center rounded-sm border border-border/60 bg-control px-1 font-mono text-[10px]">
            ↑
          </kbd>
          <kbd className="inline-flex items-center rounded-sm border border-border/60 bg-control px-1 font-mono text-[10px]">
            ↓
          </kbd>
          <span>to move</span>
        </span>
        <span className="flex items-center gap-1 text-[11px] text-faint">
          <kbd className="inline-flex items-center rounded-sm border border-border/60 bg-control px-1 font-mono text-[10px]">
            ↵
          </kbd>
          <span>to open</span>
        </span>
        <span className="flex items-center gap-1 text-[11px] text-faint">
          <kbd className="inline-flex items-center rounded-sm border border-border/60 bg-control px-1 font-mono text-[10px]">
            Esc
          </kbd>
          <span>to close</span>
        </span>
      </div>
      </Command>
    </CommandDialog>
  )
}
