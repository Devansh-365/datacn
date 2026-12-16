import type { Metadata } from "next"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { blocks } from "@/content/blocks"
import { PreviewTabs } from "@/components/site/preview-tabs"
import { InstallCommand } from "@/components/site/install-command"
import { highlight } from "@/lib/highlight"
import { RunDetail } from "@/registry/datacn/blocks/run-detail"
import { DatasetExplorer } from "@/registry/datacn/blocks/dataset-explorer"
import { UsageOverview } from "@/registry/datacn/blocks/usage-overview"
import { FleetBoard, type FleetScraper } from "@/registry/datacn/blocks/fleet-board"
import type { TimelineEvent } from "@/registry/datacn/ui/timeline"
import type { LogLine } from "@/registry/datacn/ui/log-viewer"
import type { Run } from "@/registry/datacn/ui/runs-table"
import type { CostItem } from "@/registry/datacn/ui/cost-breakdown"
import apifyRun from "@/content/fixtures/apify-run.json"
import timelineEvents from "@/content/fixtures/timeline-events.json"
import logs from "@/content/fixtures/logs.json"
import dataset from "@/content/fixtures/dataset.json"
import costs from "@/content/fixtures/costs.json"
import runs from "@/content/fixtures/runs.json"
import fleetBoard from "@/content/fixtures/fleet-board.json"

export const metadata: Metadata = {
  title: "Blocks",
  description:
    "Pre-built page sections for scraper dashboards and data pipeline apps. Each installs as one shadcn registry item.",
  alternates: { canonical: "/blocks" },
}

async function loadFiles(paths: string[]) {
  const results = await Promise.all(
    paths.map(async (p) => {
      try {
        const source = await readFile(join(process.cwd(), p), "utf8")
        return { name: p.split("/").pop()!, source, html: await highlight(source, "tsx") }
      } catch {
        return null
      }
    })
  )
  return results.filter((f): f is { name: string; source: string; html: string } => f !== null)
}

export default async function BlocksPage() {
  const [runDetailFiles, datasetExplorerFiles, usageOverviewFiles, fleetBoardFiles] = await Promise.all([
    loadFiles(["registry/datacn/blocks/run-detail.tsx"]),
    loadFiles(["registry/datacn/blocks/dataset-explorer.tsx"]),
    loadFiles(["registry/datacn/blocks/usage-overview.tsx"]),
    loadFiles(["registry/datacn/blocks/fleet-board.tsx"]),
  ])

  const previews: Record<string, React.ReactNode> = {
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
    "dataset-explorer": (
      <DatasetExplorer
        data={dataset as Record<string, unknown>[]}
        exportFilename="scraped-products"
      />
    ),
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
    "fleet-board": <FleetBoard scrapers={fleetBoard as FleetScraper[]} staleAfterHours={24} />,
  }

  const filesBySlug: Record<string, { name: string; html: string; source: string }[]> = {
    "run-detail": runDetailFiles,
    "dataset-explorer": datasetExplorerFiles,
    "usage-overview": usageOverviewFiles,
    "fleet-board": fleetBoardFiles,
  }

  return (
    <div className="container-page py-12 pb-20">
      <h1 className="font-display text-[42px] leading-tight">Blocks</h1>
      <p className="mt-2 text-[17px] text-muted-foreground">
        Pre-built page sections for scraper dashboards and data pipeline apps. Each installs as one registry item.
      </p>

      <div className="mt-14 flex flex-col gap-20">
        {blocks.map((block) => (
          <section key={block.slug} aria-labelledby={`block-${block.slug}`}>
            <h2
              id={`block-${block.slug}`}
              className="font-display text-2xl"
            >
              {block.name}
            </h2>
            <p className="mt-1.5 text-[15px] text-muted-foreground">{block.description}</p>

            <div className="mt-5">
              <PreviewTabs
                preview={previews[block.slug]}
                files={filesBySlug[block.slug] ?? []}
              />
            </div>

            <div className="mt-5">
              <InstallCommand slug={block.slug} />
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
