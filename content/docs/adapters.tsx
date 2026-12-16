import { CodeBlock } from "@/components/site/code-block"

export const meta = {
  title: "Data adapters",
  description:
    "Thin functions that map vendor data shapes to component props, with no vendor code in the core.",
}

const installCmd = `npx shadcn@latest add @datacn/adapter-apify`

const usageExample = `import { fromApifyRun } from "@/lib/adapter-apify"
import { RunStatusBadge } from "@/components/ui/run-status-badge"
import { Timeline }       from "@/components/ui/timeline"
import { CrawlProgress }  from "@/components/ui/crawl-progress"
import { CostBreakdown }  from "@/components/ui/cost-breakdown"
import { CreditMeter }    from "@/components/ui/credit-meter"

export function RunDetail({ run }: { run: ApifyRun }) {
  // Cost items are built from run.usageUsd (present on Apify API v2 responses).
  // Pass options.prices if you need to override or supply unit costs manually.
  const { status, timeline, progress, usage, meter } = fromApifyRun(run)

  return (
    <div className="space-y-6">
      <RunStatusBadge status={status} />
      <Timeline events={timeline} />
      <CrawlProgress stats={progress} />
      {usage.length > 0 && <CostBreakdown items={usage} />}
      {meter && <CreditMeter {...meter} />}
    </div>
  )
}`

const runsExample = `import { fromApifyRuns } from "@/lib/adapter-apify"
import { RunsTable }      from "@/components/ui/runs-table"

// runs: ApifyRun[] from your Apify API response
const rows = fromApifyRuns(runs)
return <RunsTable runs={rows} />`

const datasetExample = `import { fromApifyDataset } from "@/lib/adapter-apify"
import { DatasetTable }     from "@/components/ui/dataset-table"

// items: the dataset items array from Apify
const { data, columns } = fromApifyDataset(items)
return <DatasetTable data={data} columns={columns} />`

const datasetFlattenExample = `// Flatten nested objects one level deep
const { data, columns } = fromApifyDataset(items, { flatten: true })
// { "address.city": "Prague", "address.zip": "11000" }`

const inputSchemaExample = `import { fromApifyInputSchema } from "@/lib/adapter-apify"
import { InputSchemaForm }     from "@/components/ui/input-schema-form"

// schema: the actor's INPUT_SCHEMA.json
const jsonSchema = fromApifyInputSchema(schema)
return <InputSchemaForm schema={jsonSchema} onSubmit={handleSubmit} />`

const fromApifyRunSig = `function fromApifyRun(run: ApifyRun): {
  status:   RunStatus       // for RunStatusBadge
  timeline: TimelineEvent[] // for Timeline
  progress: CrawlStats      // for CrawlProgress
  usage:    CostItem[]      // for CostBreakdown
  meter?:   CreditMeterProps // for CreditMeter (only when options.memoryMbytes + timeoutSecs are set)
}`

const fromApifyRunsSig = `function fromApifyRuns(runs: ApifyRun[]): Run[]`

const fromApifyDatasetSig = `function fromApifyDataset(
  items:    Record<string, unknown>[],
  options?: { flatten?: boolean },
): { data: Record<string, unknown>[]; columns: ColumnDef[] }`

const fromApifyInputSchemaSig = `function fromApifyInputSchema(schema: ApifyInputSchema): JSONSchema7`

const fromApifyRunsToFleetSig = `function fromApifyRunsToFleet(
  actors: ApifyActorRuns[],
  options?: { degradedThreshold?: number; criticalThreshold?: number },
): FleetScraper[]`

const fromApifyRunsToFleetExample = `import { fromApifyRunsToFleet } from "@/lib/adapter-apify"
import { FleetBoard } from "@/components/blocks/fleet-board"

// runs and itemCounts come from your Apify API responses
const scrapers = fromApifyRunsToFleet([
  {
    actorId: "my-org/product-scraper",
    actorName: "Product Scraper",
    runs,
    itemCounts,
    currentItems,
    previousItems,
  },
])
return <FleetBoard scrapers={scrapers} />`

const fromApifyDatasetsToFieldHealthSig = `function fromApifyDatasetsToFieldHealth(
  currentItems: Record<string, unknown>[],
  previousRunsItems: Record<string, unknown>[][],
  options?: { degradedThreshold?: number; criticalThreshold?: number },
): { fields: FieldHealthItem[]; itemCount: { current: number; baseline: number } }`

const fromApifyDatasetsToFieldHealthExample = `import { fromApifyDatasetsToFieldHealth } from "@/lib/adapter-apify"
import { FieldHealth } from "@/components/ui/field-health"

// currentItems: latest dataset, previousRunsItems: prior datasets oldest-first
const { fields, itemCount } = fromApifyDatasetsToFieldHealth(currentItems, previousRunsItems)
return <FieldHealth fields={fields} itemCount={itemCount} />`

const fromApifyDatasetsToChangeFeedSig = `function fromApifyDatasetsToChangeFeed(
  previousItems: Record<string, unknown>[],
  currentItems: Record<string, unknown>[],
  keyField: string | ((item: Record<string, unknown>) => string),
): ChangeEvent[]`

const fromApifyDatasetsToChangeFeedExample = `import { fromApifyDatasetsToChangeFeed } from "@/lib/adapter-apify"
import { ChangeFeed } from "@/components/ui/change-feed"

// Compare two consecutive dataset snapshots by URL
const events = fromApifyDatasetsToChangeFeed(previousItems, currentItems, "url")
return <ChangeFeed events={events} keyField="url" />`

const fromApifyWebhookDispatchesSig = `function fromApifyWebhookDispatches(
  dispatches: ApifyWebhookDispatch[],
): WebhookDelivery[]`

const fromApifyWebhookDispatchesExample = `import { fromApifyWebhookDispatches } from "@/lib/adapter-apify"
import { WebhookDeliveries } from "@/components/ui/webhook-deliveries"

// dispatches: response from GET /v2/webhook-dispatches
const deliveries = fromApifyWebhookDispatches(dispatches)
return <WebhookDeliveries deliveries={deliveries} />`

export default function AdaptersContent() {
  return (
    <div>
      <section className="mt-10">
        <h2 className="mb-3 text-2xl">What adapters do</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          datacn components accept generic props: an array of objects, a list of timeline events, a
          crawl stats block. They know nothing about Apify, Crawlee, or any other platform. Adapters
          are thin mapping functions that sit between your data source and the component, converting
          the vendor shape to the props the component expects. The core components stay portable and
          testable on their own.
        </p>
        <p className="mt-3 text-[15px] text-muted-foreground leading-relaxed">
          Each adapter ships as a separate registry item so the components carry no vendor
          dependency.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Apify adapter</h2>
        <p className="mb-4 text-[15px] text-muted-foreground leading-relaxed">
          Converts Apify actor run objects, dataset items, and input schema definitions to the props
          each component expects. Install it once; it pulls the datacn components it depends on
          automatically.
        </p>
        <CodeBlock code={installCmd} lang="bash" />
        <p className="mt-4 rounded-lg border bg-card px-4 py-3 text-[14px] leading-relaxed text-muted-foreground">
          Need the scraper as well? GetAScraper, which makes datacn, publishes hundreds of
          ready-made scrapers on the{" "}
          <a
            href="https://apify.com/getascraper"
            target="_blank"
            rel="noreferrer"
            className="text-brand-text hover:underline"
          >
            Apify Store
          </a>
          . Their runs and datasets go straight into the adapter.
        </p>

        <div className="mt-10 space-y-10">

          <div>
            <p className="mb-1 text-[14px] font-medium text-foreground">fromApifyRun</p>
            <p className="mb-3 text-[13px] text-muted-foreground">
              Takes a single Apify actor run object and returns props for RunStatusBadge, Timeline,
              CrawlProgress, CostBreakdown, and CreditMeter. The{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                meter
              </code>{" "}
              field is only populated when{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                options.memoryMbytes
              </code>{" "}
              and{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                options.timeoutSecs
              </code>{" "}
              are present in the run object.
            </p>
            <CodeBlock code={fromApifyRunSig} lang="ts" />
            <div className="mt-4">
              <CodeBlock code={usageExample} lang="tsx" />
            </div>
          </div>

          <div>
            <p className="mb-1 text-[14px] font-medium text-foreground">fromApifyRuns</p>
            <p className="mb-3 text-[13px] text-muted-foreground">
              Converts an array of Apify run objects to rows for RunsTable. Actor names are
              normalised from{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                actId
              </code>{" "}
              (e.g.{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                apify~web-scraper
              </code>{" "}
              becomes{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                apify/web-scraper
              </code>
              ). Item count defaults to{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                0
              </code>{" "}
              because the count lives on the dataset, not the run; enrich it after fetching dataset
              stats if you need it.
            </p>
            <CodeBlock code={fromApifyRunsSig} lang="ts" />
            <div className="mt-4">
              <CodeBlock code={runsExample} lang="tsx" />
            </div>
          </div>

          <div>
            <p className="mb-1 text-[14px] font-medium text-foreground">fromApifyDataset</p>
            <p className="mb-3 text-[13px] text-muted-foreground">
              Takes a dataset items array and returns typed data rows plus inferred column
              definitions for DatasetTable. Drops Apify-internal keys prefixed with{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                #
              </code>{" "}
              (such as{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                #debug
              </code>{" "}
              and{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                #error
              </code>
              ) automatically. Pass{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                {"{ flatten: true }"}
              </code>{" "}
              to expand nested objects one level deep.
            </p>
            <CodeBlock code={fromApifyDatasetSig} lang="ts" />
            <div className="mt-4">
              <CodeBlock code={datasetExample} lang="tsx" />
            </div>
            <div className="mt-4">
              <CodeBlock code={datasetFlattenExample} lang="tsx" />
            </div>
          </div>

          <div>
            <p className="mb-1 text-[14px] font-medium text-foreground">fromApifyInputSchema</p>
            <p className="mb-3 text-[13px] text-muted-foreground">
              Converts an Apify actor input schema to a plain JSON Schema 7 object for
              InputSchemaForm. The Apify format is already a JSON Schema extension (it adds{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                editor
              </code>
              ,{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                sectionCaption
              </code>
              , and{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                prefill
              </code>
              ), so InputSchemaForm renders Apify actor inputs without any extra wiring.
            </p>
            <CodeBlock code={fromApifyInputSchemaSig} lang="ts" />
            <div className="mt-4">
              <CodeBlock code={inputSchemaExample} lang="tsx" />
            </div>
          </div>

        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Monitoring adapters</h2>
        <p className="mb-4 text-[15px] text-muted-foreground leading-relaxed">
          These four functions connect Apify run and dataset data to the monitoring components.
          They all require the{" "}
          <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
            monitoring
          </code>{" "}
          lib (installed automatically as a dependency).
        </p>

        <div className="mt-10 space-y-10">

          <div>
            <p className="mb-1 text-[14px] font-medium text-foreground">fromApifyRunsToFleet</p>
            <p className="mb-3 text-[13px] text-muted-foreground">
              Groups actor runs by actor and builds a{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                FleetScraper[]
              </code>{" "}
              for FleetBoard. Status comes from the latest run. Items per hour and the sparkline
              history are computed from run durations and item counts. Pass{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                currentItems
              </code>{" "}
              and{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                previousItems
              </code>{" "}
              to get per-field health data alongside each scraper card.
            </p>
            <CodeBlock code={fromApifyRunsToFleetSig} lang="ts" />
            <div className="mt-4">
              <CodeBlock code={fromApifyRunsToFleetExample} lang="tsx" />
            </div>
          </div>

          <div>
            <p className="mb-1 text-[14px] font-medium text-foreground">fromApifyDatasetsToFieldHealth</p>
            <p className="mb-3 text-[13px] text-muted-foreground">
              Computes per-field fill rates for the current run and compares them against the
              median across previous runs. Returns{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                fields
              </code>{" "}
              and an{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                itemCount
              </code>{" "}
              object ready for FieldHealth. Fields with no previous runs use the current rate as
              their own baseline, so they always start healthy.
            </p>
            <CodeBlock code={fromApifyDatasetsToFieldHealthSig} lang="ts" />
            <div className="mt-4">
              <CodeBlock code={fromApifyDatasetsToFieldHealthExample} lang="tsx" />
            </div>
          </div>

          <div>
            <p className="mb-1 text-[14px] font-medium text-foreground">fromApifyDatasetsToChangeFeed</p>
            <p className="mb-3 text-[13px] text-muted-foreground">
              Compares two dataset snapshots and returns a{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                ChangeEvent[]
              </code>{" "}
              for ChangeFeed. Each event describes an added, removed, or changed item with
              field-level old and new values. Pass a field name or a key function to identify
              items across runs.
            </p>
            <CodeBlock code={fromApifyDatasetsToChangeFeedSig} lang="ts" />
            <div className="mt-4">
              <CodeBlock code={fromApifyDatasetsToChangeFeedExample} lang="tsx" />
            </div>
          </div>

          <div>
            <p className="mb-1 text-[14px] font-medium text-foreground">fromApifyWebhookDispatches</p>
            <p className="mb-3 text-[13px] text-muted-foreground">
              Converts the Apify webhook dispatch list to{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                WebhookDelivery[]
              </code>{" "}
              for WebhookDeliveries. HTTP status and duration come from the last call attempt.
              Dispatches with the same{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                eventType
              </code>{" "}
              and{" "}
              <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
                actorRunId
              </code>{" "}
              are marked as duplicates.
            </p>
            <CodeBlock code={fromApifyWebhookDispatchesSig} lang="ts" />
            <div className="mt-4">
              <CodeBlock code={fromApifyWebhookDispatchesExample} lang="tsx" />
            </div>
          </div>

        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Planned adapters</h2>
        <p className="mb-4 text-[15px] text-muted-foreground leading-relaxed">
          The following adapters are planned for Phase 2:
        </p>
        <ul className="space-y-2 text-[14px] text-muted-foreground">
          <li className="flex gap-2">
            <span aria-hidden>-</span>
            <span>
              <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
                @datacn/adapter-crawlee
              </code>{" "}
              for Crawlee request queues and crawling stats.
            </span>
          </li>
          <li className="flex gap-2">
            <span aria-hidden>-</span>
            <span>
              <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
                @datacn/adapter-firecrawl
              </code>{" "}
              for Firecrawl scrape and crawl responses.
            </span>
          </li>
        </ul>
        <p className="mt-4 text-[14px] text-muted-foreground">
          Working with another platform and want to contribute an adapter? See{" "}
          <a
            href="https://github.com/Devansh-365/datacn/blob/main/CONTRIBUTING.md"
            target="_blank"
            rel="noreferrer"
            className="text-brand-text hover:underline"
          >
            CONTRIBUTING.md
          </a>
          .
        </p>
      </section>
    </div>
  )
}
