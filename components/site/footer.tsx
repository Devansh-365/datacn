import Link from "next/link"
import { Logo } from "./logo"
import { ByGetAScraper } from "./by-getascraper"
import { ThemeToggle } from "./theme-toggle"
import { site } from "@/lib/site"

const columns = [
  {
    title: "Product",
    links: [
      { href: "/components", label: "Components" },
      { href: "/blocks", label: "Blocks" },
      { href: "/tools", label: "Free tools" },
      { href: "/docs", label: "Docs" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: site.github, label: "GitHub" },
      { href: "/llms.txt", label: "llms.txt" },
      { href: "/r/registry.json", label: "Registry index" },
      { href: "/docs/agents", label: "Agent install" },
    ],
  },
  {
    title: "Tools",
    links: [
      { href: "/tools/json-viewer", label: "JSON viewer" },
      { href: "/tools/json-compare", label: "JSON compare" },
      { href: "/tools/cron-generator", label: "Cron generator" },
      { href: "/tools/json-to-csv", label: "JSON to CSV" },
    ],
  },
  {
    title: "Made by",
    links: [
      { href: site.author.url, label: site.author.name },
      { href: site.getascraper, label: "GetAScraper" },
      { href: site.getascraperApify, label: "GetAScraper on Apify" },
      { href: "/docs/license", label: "MIT license" },
    ],
  },
]

export function Footer() {
  return (
    <footer className="mt-24 border-t">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Logo />
            <ByGetAScraper />
          </div>
          <p className="max-w-64 text-[13px] leading-relaxed text-muted-foreground">
            Screens for scrapers and data pipelines, built by GetAScraper, which runs hundreds of scrapers on Apify.
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h2 className="mb-3 font-sans text-[13px] font-medium tracking-normal">{col.title}</h2>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="container-page flex items-center justify-between border-t py-5 text-xs text-muted-foreground">
        <span>© {new Date().getFullYear()} datacn by GetAScraper. MIT licensed.</span>
        <ThemeToggle />
      </div>
    </footer>
  )
}
