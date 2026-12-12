import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRightIcon } from "@phosphor-icons/react/ssr"
import { components } from "@/content/components"
import { ComponentGrid } from "@/components/site/component-grid"
import { HeroPreview } from "@/components/site/hero-preview"
import { HeroInstall } from "@/components/site/hero-install"
import { ConnectAgentButton } from "@/components/site/connect-agent-button"
import { Faq } from "@/components/site/faq"
import { AnnouncementBar } from "@/components/site/announcement-bar"
import { ConnectAgent } from "@/components/site/connect-agent"
import { CodeBlock } from "@/components/site/code-block"
import { BlockShowcase } from "@/components/site/block-showcase"
import { blocks } from "@/content/blocks"
import { site } from "@/lib/site"
import { RunsTable, type Run } from "@/registry/datacn/ui/runs-table"
import { RunDetail } from "@/registry/datacn/blocks/run-detail"
import { DatasetExplorer } from "@/registry/datacn/blocks/dataset-explorer"
import { UsageOverview } from "@/registry/datacn/blocks/usage-overview"
import type { TimelineEvent } from "@/registry/datacn/ui/timeline"
import type { LogLine } from "@/registry/datacn/ui/log-viewer"
import type { CostItem } from "@/registry/datacn/ui/cost-breakdown"
import apifyRun from "@/content/fixtures/apify-run.json"
import timelineEvents from "@/content/fixtures/timeline-events.json"
import logs from "@/content/fixtures/logs.json"
import dataset from "@/content/fixtures/dataset.json"
import costs from "@/content/fixtures/costs.json"
import runs from "@/content/fixtures/runs.json"

export const metadata: Metadata = { alternates: { canonical: "/" } }

const questions = [
  {
    ask: "Why did today's export have 40 fewer rows?",
    answer: "Compare two runs and see every added, removed and edited field.",
    component: "Dataset Diff",
    slug: "dataset-diff",
  },
  {
    ask: "Can I get this in Excel?",
    answer: "Filter the rows, then download them as CSV, JSON, JSONL or XLSX.",
    component: "Dataset Table",
    slug: "dataset-table",
  },
  {
    ask: "Why did the 3am run fail?",
    answer: "Walk through the run step by step, then jump to the line in the logs where it broke.",
    component: "Run Timeline and Log Viewer",
    slug: "timeline",
  },
  {
    ask: "Can it run every weekday at 9?",
    answer: "Build the schedule, read it back in plain English and check the next five runs.",
    component: "Cron Builder",
    slug: "cron-builder",
  },
  {
    ask: "What do I change to scrape a new site?",
    answer: "Your scraper's input schema becomes a form that catches bad values before the run starts.",
    component: "Input Schema Form",
    slug: "input-schema-form",
  },
  {
    ask: "How much of my budget is left?",
    answer: "Usage against the limit, turning amber and then red as it fills up.",
    component: "Credit Meter",
    slug: "credit-meter",
  },
]

const blockPreviews: Record<string, React.ReactNode> = {
  "run-detail": (
    <RunDetail
      runId={apifyRun.id}
      actorName={apifyRun.actId}
      status={apifyRun.status as "SUCCEEDED"}
      durationMs={apifyRun.stats.durationMillis}
      costUsd={apifyRun.usageTotalUsd}
      events={timelineEvents as TimelineEvent[]}
      logs={logs as LogLine[]}
      output={apifyRun}
    />
  ),
  "dataset-explorer": <DatasetExplorer data={dataset as Record<string, unknown>[]} exportFilename="scraped-products" />,
  "usage-overview": (
    <UsageOverview
      computeUsed={128.4}
      computeTotal={500}
      proxyUsed={1.84}
      proxyTotal={10}
      costItems={costs as CostItem[]}
      runs={(runs as Run[]).slice(0, 8)}
      computeResetsOn="Jan 1"
      proxyResetsOn="Jan 1"
    />
  ),
}

const adapterExample = `import { fromApifyRuns } from "@/lib/adapter-apify"
import { RunsTable } from "@/components/ui/runs-table"

// runs: the items from GET /v2/actor-runs
export function RecentRuns({ runs }) {
  return <RunsTable runs={fromApifyRuns(runs)} />
}`

const steps = [
  {
    title: "Add a component",
    body: "One shadcn command copies the file into components/ui. There is no package to keep up to date.",
  },
  {
    title: "Pass it your data",
    body: "Each one takes plain arrays and objects. If you use Apify, the adapter maps runs, datasets and input schemas for you.",
  },
  {
    title: "Change what you need",
    body: "Rename columns, swap colors or delete a feature. It is your code now, styled with your Tailwind theme.",
  },
]

function SectionHeading({ title, body, href, linkLabel }: { title: string; body?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <h2 className="text-balance text-[32px] leading-tight tracking-[-0.02em] md:text-[36px]">{title}</h2>
        {body && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">{body}</p>}
      </div>
      {href && (
        <Link href={href} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          {linkLabel} <ArrowRightIcon className="size-4" />
        </Link>
      )}
    </div>
  )
}

export default function HomePage() {
  return (
    <>
      <AnnouncementBar />
      {/* Hero */}
      <section className="container-content pt-20 pb-14 text-center md:pt-28">
        <Link
          href="/docs/mcp"
          className="mx-auto mb-7 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand-soft py-1 pl-1 pr-3 text-[13px] text-brand-text transition-opacity hover:opacity-85"
        >
          <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-medium text-white">New</span>
          Your coding agent can now install components
          <ArrowRightIcon className="size-3.5" />
        </Link>
        <h1 className="mx-auto max-w-3xl text-[40px] leading-[1.05] tracking-[-0.035em] md:text-[56px]">
          Ready-made screens for scrapers and data pipelines
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-muted-foreground">
          Run output, diffs between runs, CSV exports, input forms and schedules. Add any of them to your app with one
          command. The code lands in your repo, so you can change anything.
        </p>
        <div className="mt-6 flex flex-wrap items-end justify-center gap-3">
          <Link
            href="/components"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-[opacity,transform] duration-150 ease-snappy hover:opacity-90 motion-safe:active:scale-[0.98]"
          >
            Browse components
            <ArrowRightIcon className="size-4" />
          </Link>
          <ConnectAgentButton />
        </div>
        <div className="mt-5 flex justify-center">
          <HeroInstall />
        </div>
      </section>

      <section aria-label="Live preview" className="container-page">
        <HeroPreview />
      </section>

      {/* Questions every data product gets */}
      <section className="container-page mt-32">
        <SectionHeading
          title="Every scraper gets the same questions"
          body="Sooner or later a customer or a teammate asks one of these. Each card is the component that answers it."
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {questions.map((q) => (
            <Link
              key={q.slug}
              href={`/components/${q.slug}`}
              className="group flex flex-col rounded-xl border bg-card p-6 transition-[border-color,background-color] duration-150 hover:border-foreground/15"
            >
              <p className="font-display text-lg leading-snug">&ldquo;{q.ask}&rdquo;</p>
              <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{q.answer}</p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[13px] text-brand-text">
                {q.component}
                <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="container-page mt-32">
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div>
            <h2 className="text-balance text-[32px] leading-tight tracking-[-0.02em] md:text-[36px]">
              From your scraper&rsquo;s API to a working screen
            </h2>
            <ol className="mt-10 space-y-8">
              {steps.map((step, i) => (
                <li key={step.title} className="grid grid-cols-[32px_minmax(0,1fr)] gap-4">
                  <span className="grid size-8 place-items-center rounded-full border bg-surface font-mono text-[12px] text-muted-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-[16px]">{step.title}</h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link
              href="/docs/adapters"
              className="mt-10 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              How the Apify adapter works <ArrowRightIcon className="size-3.5" />
            </Link>
          </div>
          <div className="min-w-0 space-y-3">
            <CodeBlock code={adapterExample} lang="tsx" />
            <div className="overflow-hidden rounded-xl border bg-card">
              <div className="border-b px-4 py-2.5 font-mono text-[11px] text-faint">Rendered</div>
              <RunsTable runs={(runs as Run[]).slice(0, 4)} />
            </div>
          </div>
        </div>
      </section>

      {/* Components */}
      <section id="components" className="container-page mt-32 scroll-mt-20">
        <SectionHeading
          title={`${components.length} components, one command each`}
          body="After install, each one is a file in components/ui that you own and can edit."
          href="/components"
          linkLabel="View all"
        />
        <ComponentGrid items={components} />
      </section>

      {/* Blocks */}
      <section className="container-page mt-32">
        <SectionHeading
          title="Whole pages, already wired together"
          body="Blocks combine the components into the screens a scraper product needs most. Install one and fill in your data."
        />
        <BlockShowcase
          items={blocks.map((b) => ({
            slug: b.slug,
            name: b.name,
            description: b.description,
            preview: blockPreviews[b.slug],
          }))}
        />
      </section>

      {/* Agent */}
      <section className="container-page mt-32">
        <div className="rounded-2xl border bg-surface px-6 py-14 text-center md:px-12 md:py-16">
          <h2 className="mx-auto max-w-2xl text-balance text-[32px] leading-tight tracking-[-0.02em] md:text-[36px]">
            Let your coding agent do the installing
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            Add datacn as an MCP server. Then ask for &ldquo;a table of my last runs&rdquo; and your agent finds the
            component, reads its props and runs the install for you.
          </p>
          <ConnectAgent className="mt-10" />
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page mt-32">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
          <div>
            <h2 className="text-[32px] leading-tight tracking-[-0.02em] md:text-[36px]">Questions</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
              Something missing?{" "}
              <a href={`${site.github}/issues`} target="_blank" rel="noreferrer" className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
                Open an issue on GitHub
              </a>
              .
            </p>
          </div>
          <Faq />
        </div>
      </section>

      {/* Closing call to action */}
      <section className="container-page mt-32 mb-8">
        <div className="flex flex-col items-center rounded-2xl border bg-surface px-6 py-16 text-center md:py-20">
          <h2 className="max-w-xl text-[32px] leading-tight tracking-[-0.02em] md:text-[40px]">Start with one screen</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Pick the screen your users ask about most. Add the rest when you need them.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/components"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-[opacity,transform] duration-150 ease-snappy hover:opacity-90 motion-safe:active:scale-[0.98]"
            >
              Browse components
              <ArrowRightIcon className="size-4" />
            </Link>
            <HeroInstall />
          </div>
        </div>
      </section>
    </>
  )
}
