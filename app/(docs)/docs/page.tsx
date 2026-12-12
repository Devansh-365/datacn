import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRightIcon } from "@phosphor-icons/react/ssr"
import { components } from "@/content/components"
import { docsNav } from "@/content/docs"
import { categoryLabels } from "@/content/types"
import { site } from "@/lib/site"

export const metadata: Metadata = {
  title: "Introduction",
  description: site.description,
  alternates: { canonical: "/docs" },
}

const nextDoc = docsNav[1]

export default function DocsIntroPage() {
  const liveCount = components.filter((c) => c.status === "live").length
  const totalCount = components.length

  return (
    <article className="max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Link href="/" className="hover:text-foreground">datacn</Link>
        <span>/</span>
        <span className="text-foreground">Docs</span>
      </nav>

      <h1 className="text-[42px] leading-tight">Introduction</h1>
      <p className="mt-3 text-[17px] text-muted-foreground leading-relaxed">
        datacn is an open source set of shadcn components for data pipeline and scraping
        applications. Each component ships as source code you install directly into your project, the
        same way every other shadcn component works.
      </p>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">What it is</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          Building scraper dashboards and pipeline UIs means reaching for the same primitives over
          and over: a JSON tree to inspect run output, a diff view to compare dataset snapshots, a
          cron builder for scheduling, a table with CSV export. datacn packages these as typed React
          components built on top of your existing shadcn setup. They sit alongside your other
          shadcn components and make no calls to datacn servers.
        </p>
        <p className="mt-3 text-[15px] text-muted-foreground leading-relaxed">
          Components accept generic props, so they work with any data source. If you use Apify,
          Crawlee, or Firecrawl, the optional{" "}
          <Link href="/docs/adapters" className="text-brand-text hover:underline">
            data adapters
          </Link>{" "}
          map vendor shapes to component props in one function call.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">
          Components{" "}
          <span className="text-muted-foreground text-[16px] font-normal">
            {liveCount} live, {totalCount} total
          </span>
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {components.map((c) => (
            <Link
              key={c.slug}
              href={`/components/${c.slug}`}
              className="rounded-xl border bg-card p-4 transition-colors hover:border-foreground/15"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-[15px] font-medium">{c.name}</p>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">
                    {categoryLabels[c.category]}
                  </span>
                  {c.status !== "live" && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground uppercase tracking-wide">
                      soon
                    </span>
                  )}
                </div>
              </div>
              <p className="mt-1 text-[13px] text-muted-foreground line-clamp-2">{c.description}</p>
            </Link>
          ))}
        </div>
        <p className="mt-4 text-[13px] text-muted-foreground">
          <Link href="/components" className="text-brand-text hover:underline">
            See all components
          </Link>{" "}
          with live previews, props tables and install commands.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">How it relates to shadcn/ui</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          datacn is a third-party shadcn registry, not a fork. It sits on top of your existing
          shadcn setup and uses the same primitives (Button, Input, Select, Table, etc.) that you
          already have installed. When you run{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            npx shadcn@latest add @datacn/json-viewer
          </code>
          , the CLI copies one file into your{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            components/ui/
          </code>{" "}
          directory, installs any npm dependencies, and installs the shadcn primitives it depends on
          if they are not there yet. After that, the component is entirely yours to edit.
        </p>
        <p className="mt-3 text-[15px] text-muted-foreground leading-relaxed">
          If you are new to shadcn, start at{" "}
          <a
            href="https://ui.shadcn.com/docs/installation"
            className="text-brand-text hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            ui.shadcn.com
          </a>{" "}
          to initialise a project, then come back to install datacn components.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Free tools</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          Several components are also available as standalone browser tools with no install required:
          JSON Viewer, JSON Compare, Cron Generator, JSON to CSV, CSV Viewer, and JSONL Viewer. Each
          tool processes data entirely in your browser.
        </p>
        <p className="mt-2 text-[14px]">
          <Link href="/tools" className="text-brand-text hover:underline">
            Browse free tools
          </Link>
        </p>
      </section>

      <nav aria-label="Pagination" className="mt-14 flex justify-end border-t pt-6 text-sm">
        <Link
          href={`/docs/${nextDoc.slug}`}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
        >
          {nextDoc.title} <ArrowRightIcon className="size-4" />
        </Link>
      </nav>
    </article>
  )
}
