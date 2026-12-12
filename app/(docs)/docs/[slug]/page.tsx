import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react/ssr"
import { docsNav } from "@/content/docs"

import InstallationContent, { meta as installationMeta } from "@/content/docs/installation"
import AgentsContent, { meta as agentsMeta } from "@/content/docs/agents"
import McpContent, { meta as mcpMeta } from "@/content/docs/mcp"
import AdaptersContent, { meta as adaptersMeta } from "@/content/docs/adapters"
import AccessibilityContent, { meta as accessibilityMeta } from "@/content/docs/accessibility"
import LicenseContent, { meta as licenseMeta } from "@/content/docs/license"

type DocSlugParams = { params: Promise<{ slug: string }> }

const contentMap: Record<
  string,
  { meta: { title: string; description: string }; Content: React.FC }
> = {
  installation: { meta: installationMeta, Content: InstallationContent },
  agents: { meta: agentsMeta, Content: AgentsContent },
  mcp: { meta: mcpMeta, Content: McpContent },
  adapters: { meta: adaptersMeta, Content: AdaptersContent },
  accessibility: { meta: accessibilityMeta, Content: AccessibilityContent },
  license: { meta: licenseMeta, Content: LicenseContent },
}

export function generateStaticParams() {
  return docsNav
    .filter((d) => d.slug !== "")
    .map((d) => ({ slug: d.slug }))
}

export async function generateMetadata({ params }: DocSlugParams): Promise<Metadata> {
  const { slug } = await params
  const entry = contentMap[slug]
  if (!entry) return {}
  return {
    title: entry.meta.title,
    description: entry.meta.description,
    alternates: { canonical: `/docs/${slug}` },
  }
}

export default async function DocPage({ params }: DocSlugParams) {
  const { slug } = await params
  const entry = contentMap[slug]
  if (!entry) notFound()

  const { Content } = entry
  const navItems = docsNav as readonly { slug: string; title: string }[]
  const index = navItems.findIndex((d) => d.slug === slug)
  const prevItem = navItems[index - 1]
  const nextItem = navItems[index + 1]

  function prevHref(item: { slug: string }) {
    return item.slug === "" ? "/docs" : `/docs/${item.slug}`
  }
  function nextHref(item: { slug: string }) {
    return item.slug === "" ? "/docs" : `/docs/${item.slug}`
  }

  return (
    <article className="max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          datacn
        </Link>
        <span>/</span>
        <Link href="/docs" className="hover:text-foreground">
          Docs
        </Link>
        <span>/</span>
        <span className="text-foreground">{entry.meta.title}</span>
      </nav>

      <h1 className="text-[42px] leading-tight">{entry.meta.title}</h1>
      <p className="mt-3 text-[17px] text-muted-foreground leading-relaxed">{entry.meta.description}</p>

      <Content />

      <nav aria-label="Pagination" className="mt-14 flex justify-between gap-4 border-t pt-6 text-sm">
        {prevItem ? (
          <Link
            href={prevHref(prevItem)}
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" /> {prevItem.title}
          </Link>
        ) : (
          <span />
        )}
        {nextItem ? (
          <Link
            href={nextHref(nextItem)}
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            {nextItem.title} <ArrowRightIcon className="size-4" />
          </Link>
        ) : null}
      </nav>
    </article>
  )
}
