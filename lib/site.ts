const _siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ui.getascraper.com"

export const site = {
  name: "datacn",
  url: _siteUrl,
  mcpUrl: `${_siteUrl}/mcp`,
  description:
    "React components for scraper and data pipeline apps: a JSON viewer, run diffs, an export table, a cron builder and live logs. Install them with the shadcn CLI.",
  github: "https://github.com/Devansh-365/datacn",
  author: { name: "Devansh Tiwari", url: "https://devanshtiwari.com" },
  getascraper: "https://getascraper.com",
  getascraperApify: "https://apify.com/getascraper",
} as const

export function registryUrl(slug: string) {
  return `${site.url}/r/${slug}.json`
}

export function installCommand(slug: string, mode: "namespace" | "url" = "namespace") {
  return mode === "namespace"
    ? `npx shadcn@latest add @datacn/${slug}`
    : `npx shadcn@latest add ${registryUrl(slug)}`
}
