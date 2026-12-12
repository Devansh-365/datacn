/**
 * MCP catalog: pure data functions for search, list, get and install commands.
 * No transport or HTTP logic here — the route wires tools to these functions.
 */
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { components } from "@/content/components"
import { blocks } from "@/content/blocks"
import { installCommand, registryUrl } from "@/lib/site"

// ─── Types ────────────────────────────────────────────────────────────────────

export type CatalogKind = "component" | "block" | "adapter"

export interface CatalogEntry {
  name: string
  slug: string
  kind: CatalogKind
  category: string
  description: string
  installCmd: string
  registryUrl: string
}

export interface CatalogEntryDetail extends CatalogEntry {
  whenToUse?: string[]
  whenNotToUse?: string[]
  props?: { name: string; type: string; default?: string; required?: boolean; description: string }[]
  keyboard?: { keys: string; action: string }[]
  accessibility?: string[]
  usage?: string
  dependencies?: string[]
  registryDependencies?: string[]
  source?: string
}

// ─── Adapter meta ─────────────────────────────────────────────────────────────

const ADAPTER_ENTRY: CatalogEntry = {
  name: "Apify Adapter",
  slug: "adapter-apify",
  kind: "adapter",
  category: "adapters",
  description:
    "Maps Apify actor run objects, dataset items, and input schemas to datacn component props. Pure functions, no vendor SDK required.",
  installCmd: installCommand("adapter-apify"),
  registryUrl: registryUrl("adapter-apify"),
}

// ─── Build catalog ────────────────────────────────────────────────────────────

function buildEntries(): CatalogEntry[] {
  const compEntries: CatalogEntry[] = components.map((c) => ({
    name: c.name,
    slug: c.slug,
    kind: "component" as CatalogKind,
    category: c.category,
    description: c.description,
    installCmd: installCommand(c.slug),
    registryUrl: registryUrl(c.slug),
  }))

  const blockEntries: CatalogEntry[] = blocks.map((b) => ({
    name: b.name,
    slug: b.slug,
    kind: "block" as CatalogKind,
    category: "blocks",
    description: b.description,
    installCmd: installCommand(b.slug),
    registryUrl: registryUrl(b.slug),
  }))

  return [...compEntries, ...blockEntries, ADAPTER_ENTRY]
}

let _catalog: CatalogEntry[] | null = null
function getCatalog(): CatalogEntry[] {
  if (!_catalog) _catalog = buildEntries()
  return _catalog
}

// ─── Fuzzy scoring ────────────────────────────────────────────────────────────

const STOPWORDS = new Set(["a", "an", "the", "to", "of", "for", "and", "or", "my", "i", "show", "with", "in", "on", "two", "that", "me", "want", "need"])

/** Words people use for a task, mapped to words the catalog uses. */
const SYNONYMS: Record<string, string[]> = {
  compare: ["diff", "changed"],
  comparison: ["diff", "changed"],
  difference: ["diff", "changed"],
  changes: ["diff", "changed"],
  schedule: ["cron"],
  scheduling: ["cron"],
  logs: ["log"],
  download: ["export"],
  csv: ["export", "table"],
  excel: ["export"],
  spreadsheet: ["table", "export"],
  urls: ["url"],
  budget: ["credit", "cost"],
  billing: ["cost", "credit"],
  usage: ["credit", "cost"],
  screenshot: ["source", "extracted"],
  status: ["badge"],
  progress: ["crawl"],
  settings: ["schema", "form"],
  input: ["schema", "form"],
}

/** Nouns every scraping query contains; they should not decide the ranking. */
const GENERIC = new Set(["run", "runs", "scrape", "scrapes", "scraper", "scraping", "data", "dataset", "rows", "row", "page", "results", "crawl", "crawler"])

/** Each query word with its synonyms. A word counts as matched if any form of it matches. */
function tokenize(query: string): string[][] {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOPWORDS.has(w))
  return [...new Set(words)].map((w) => [w, ...(SYNONYMS[w] ?? [])])
}

function scoreEntry(entry: CatalogEntry, query: string): number {
  const q = query.toLowerCase().trim()
  if (!q) return 0
  const name = `${entry.name} ${entry.slug}`.toLowerCase()
  const comp = components.find((c) => c.slug === entry.slug)
  const body = [entry.description, entry.category, ...(comp?.whenToUse ?? [])].join(" ").toLowerCase()

  let phrase = 0
  if (name.includes(q)) phrase = 12
  else if (body.includes(q)) phrase = 6

  const groups = tokenize(q)
  let total = phrase
  let matched = 0
  for (const forms of groups) {
    let best = 0
    for (const t of forms) {
      const generic = GENERIC.has(t)
      if (name.includes(t)) best = Math.max(best, generic ? 1 : 5)
      else if (body.includes(t)) best = Math.max(best, generic ? 1 : 2)
    }
    if (best > 0) { total += best; matched++ }
  }
  const coverage = groups.length ? matched / groups.length : 0
  // Ignore entries that only share an incidental word with a longer query.
  if (phrase === 0 && coverage < 0.34) return 0
  return total + Math.round(coverage * 4)
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function searchCatalog(
  query: string,
  limit = 10
): (CatalogEntry & { score: number })[] {
  const catalog = getCatalog()
  return catalog
    .map((e) => ({ ...e, score: scoreEntry(e, query) }))
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

export function listCatalog(kind?: CatalogKind, category?: string): CatalogEntry[] {
  let entries = getCatalog()
  if (kind) entries = entries.filter((e) => e.kind === kind)
  if (category) entries = entries.filter((e) => e.category === category)
  return entries
}

function resolveSlug(name: string): CatalogEntry | undefined {
  const catalog = getCatalog()
  const slug = name.toLowerCase().replace(/\s+/g, "-")
  return (
    catalog.find((e) => e.slug === slug) ||
    catalog.find((e) => e.slug === name) ||
    catalog.find((e) => e.name.toLowerCase() === name.toLowerCase())
  )
}

function readSourceFiles(filePaths: string[]): string {
  const root = resolve(process.cwd())
  return filePaths
    .map((fp) => {
      try {
        const content = readFileSync(resolve(root, fp), "utf8")
        return "```tsx title=\"" + fp + "\"\n" + content + "\n```"
      } catch {
        return "<!-- source not found: " + fp + " -->"
      }
    })
    .join("\n\n")
}

export function getCatalogItem(
  name: string,
  includeSource = true
): CatalogEntryDetail | { error: string; suggestions: string[] } {
  const entry = resolveSlug(name)

  if (!entry) {
    const suggestions = getCatalog()
      .map((e) => ({ slug: e.slug, score: scoreEntry(e, name) }))
      .filter((e) => e.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((e) => e.slug)
    return {
      error:
        `No component named "${name}". ` +
        (suggestions.length
          ? `Close matches: ${suggestions.join(", ")}.`
          : "Use list_components to see all available names."),
      suggestions,
    }
  }

  const detail: CatalogEntryDetail = { ...entry }

  if (entry.kind === "component") {
    const comp = components.find((c) => c.slug === entry.slug)
    if (comp) {
      detail.whenToUse = comp.whenToUse
      detail.whenNotToUse = comp.whenNotToUse
      detail.props = comp.props
      detail.keyboard = comp.keyboard
      detail.accessibility = comp.accessibility
      detail.usage = comp.usage
      detail.dependencies = comp.dependencies
      detail.registryDependencies = comp.registryDependencies
      if (includeSource) detail.source = readSourceFiles(comp.files)
    }
  } else if (entry.kind === "block") {
    const block = blocks.find((b) => b.slug === entry.slug)
    if (block && includeSource) detail.source = readSourceFiles(block.files)
  } else if (entry.kind === "adapter") {
    if (includeSource) detail.source = readSourceFiles(["registry/datacn/lib/apify.ts"])
  }

  return detail
}

export function getInstallCommand(
  names: string[],
  method: "cli" | "url" = "cli"
): string | { error: string; suggestions: string[] } {
  const resolved: string[] = []
  const missing: string[] = []

  for (const name of names) {
    const entry = resolveSlug(name)
    if (entry) {
      resolved.push(entry.slug)
    } else {
      missing.push(name)
    }
  }

  if (missing.length > 0) {
    const catalog = getCatalog()
    const suggestions = catalog
      .filter((e) => !resolved.includes(e.slug))
      .slice(0, 5)
      .map((e) => e.slug)
    return {
      error: `Unknown: ${missing.join(", ")}. Try: ${suggestions.join(", ")}`,
      suggestions,
    }
  }

  if (method === "url") {
    const urls = resolved.map((slug) => registryUrl(slug)).join(" ")
    return `npx shadcn@latest add ${urls}`
  }

  const namespaced = resolved.map((slug) => `@datacn/${slug}`).join(" ")
  return `npx shadcn@latest add ${namespaced}`
}

export function getExample(name: string): string | { error: string } {
  const entry = resolveSlug(name)
  if (!entry) {
    return { error: `No component named "${name}". Use list_components to see available names.` }
  }

  if (entry.kind === "component") {
    const root = resolve(process.cwd())
    const demoPath = resolve(root, `components/demos/${entry.slug}.tsx`)
    try {
      const content = readFileSync(demoPath, "utf8")
      return "```tsx title=\"components/demos/" + entry.slug + ".tsx\"\n" + content + "\n```"
    } catch {
      return { error: `No demo file found for "${name}".` }
    }
  }

  if (entry.kind === "block") {
    const block = blocks.find((b) => b.slug === entry.slug)
    if (!block) return { error: `Block "${name}" not found.` }
    return readSourceFiles(block.files)
  }

  return { error: `No example available for "${name}" (${entry.kind}).` }
}
