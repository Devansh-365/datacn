/**
 * Apify adapter
 *
 * Maps Apify actor run objects, dataset items, and input schema definitions
 * to the generic props each datacn component expects. Pure functions; no
 * React imports, no network calls, no vendor SDK dependency.
 *
 * Install: npx shadcn@latest add @datacn/adapter-apify
 */

import type { RunStatus }        from "@/registry/datacn/ui/run-status-badge"
import type { TimelineEvent, TimelineStatus } from "@/registry/datacn/ui/timeline"
import type { CrawlStats }       from "@/registry/datacn/ui/crawl-progress"
import type { CostItem }         from "@/registry/datacn/ui/cost-breakdown"
import type { CreditMeterProps } from "@/registry/datacn/ui/credit-meter"
import type { Run }              from "@/registry/datacn/ui/runs-table"
import type { ColumnDef }        from "@/registry/datacn/ui/dataset-table"
import type { JSONSchema7 }      from "@/registry/datacn/ui/input-schema-form"

// ─── Input types ─────────────────────────────────────────────────────────────

/** Minimal Apify actor run shape (subset of the Apify REST API v2 response). */
export interface ApifyRun {
  id?: string
  actId?: string
  status: string
  statusMessage?: string
  startedAt: string
  finishedAt?: string | null
  buildNumber?: string
  stats?: {
    durationMillis?: number
    runTimeSecs?: number
    computeUnits?: number
    memAvgBytes?: number
    memMaxBytes?: number
  }
  usageTotalUsd?: number
  /**
   * Quantities per usage type (e.g. number of compute units, dataset writes).
   * Keys match those in usageUsd.
   */
  usage?: Record<string, number>
  /**
   * USD spent per usage type. Present on Apify API v2 run objects.
   * When provided, buildCostItems derives unitCost = usageUsd[k] / usage[k].
   */
  usageUsd?: Record<string, number>
  options?: {
    build?: string
    timeoutSecs?: number
    memoryMbytes?: number
  }
  /** Crawlee / BasicCrawler stats block present on some run types. */
  crawler?: {
    requestsFinished?: number
    requestsFailed?: number
    requestsRetries?: number
    requestsFinishedPerMinute?: number
    requestAvgFinishedDurationMillis?: number
    retryHistogram?: number[]
  }
  defaultDatasetId?: string
  defaultKeyValueStoreId?: string
  defaultRequestQueueId?: string
  meta?: Record<string, unknown>
}

/**
 * Apify actor input schema. Extends JSON Schema draft-07 with Apify-specific
 * fields (editor, prefill, sectionCaption, etc.). Already compatible with
 * JSONSchema7 from InputSchemaForm; re-exported here for convenience.
 */
export type ApifyInputSchema = JSONSchema7

// ─── Internal helpers ────────────────────────────────────────────────────────

const STATUS_MAP: Record<string, RunStatus> = {
  READY:      "READY",
  RUNNING:    "RUNNING",
  SUCCEEDED:  "SUCCEEDED",
  FAILED:     "FAILED",
  TIMED_OUT:  "TIMED_OUT",
  TIMING_OUT: "TIMING_OUT",
  ABORTED:    "ABORTED",
  ABORTING:   "ABORTING",
}

function toRunStatus(raw: string): RunStatus {
  return STATUS_MAP[raw] ?? "READY"
}

/** Downgrade TIMING_OUT and ABORTING to their stable counterparts for RunsTable. */
function toRunsTableStatus(status: RunStatus): Run["status"] {
  if (status === "TIMING_OUT") return "TIMED_OUT"
  if (status === "ABORTING")   return "ABORTED"
  return status as Run["status"]
}

function statusToTimelineStatus(status: RunStatus): TimelineStatus {
  switch (status) {
    case "SUCCEEDED":               return "success"
    case "FAILED":                  return "error"
    case "TIMED_OUT":
    case "TIMING_OUT":              return "warning"
    case "RUNNING":                 return "running"
    default:                        return "info"
  }
}

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const rem = s % 60
  if (m < 60) return rem > 0 ? `${m}m ${rem}s` : `${m}m`
  const h = Math.floor(m / 60)
  const remM = m % 60
  return remM > 0 ? `${h}h ${remM}m` : `${h}h`
}

function buildTimeline(run: ApifyRun, status: RunStatus): TimelineEvent[] {
  const events: TimelineEvent[] = []

  events.push({
    id: "started",
    timestamp: run.startedAt,
    title: "Run started",
    status: "info",
    description:
      status === "RUNNING" && run.statusMessage ? run.statusMessage : undefined,
  })

  const isTerminal = ["SUCCEEDED", "FAILED", "TIMED_OUT", "ABORTED"].includes(status)

  if (run.finishedAt && isTerminal) {
    const tone = statusToTimelineStatus(status)
    const durationMs = run.stats?.durationMillis
    const dur = durationMs != null ? ` after ${formatDuration(durationMs)}` : ""

    const titleMap: Record<string, string> = {
      success: `Run succeeded${dur}`,
      error:   `Run failed${dur}`,
      warning: `Run timed out${dur}`,
      info:    `Run stopped${dur}`,
    }

    events.push({
      id: "finished",
      timestamp: run.finishedAt,
      title: titleMap[tone] ?? `Run finished${dur}`,
      status: tone,
      description: run.statusMessage ?? undefined,
      metadata:
        run.stats?.computeUnits != null
          ? { "compute units": run.stats.computeUnits.toFixed(3) }
          : undefined,
    })
  }

  return events
}

function buildCrawlStats(run: ApifyRun): CrawlStats {
  const c = run.crawler
  const handled = c?.requestsFinished ?? 0
  const failed  = c?.requestsFailed   ?? 0
  const total   = handled + failed > 0 ? handled + failed : undefined

  return {
    handled,
    total,
    queued:        0,
    failed,
    retries:       c?.requestsRetries,
    startedAt:     run.startedAt,
    ratePerMinute: c?.requestsFinishedPerMinute,
  }
}

/**
 * Human-readable labels and units for well-known Apify usage keys.
 * No prices: unit costs are derived from usageUsd / usage, or supplied by the caller.
 */
const APIFY_USAGE_META: Record<string, { label: string; unit: string }> = {
  ACTOR_COMPUTE_UNITS:               { label: "Compute units",       unit: "CU"     },
  DATASET_WRITES:                    { label: "Dataset writes",       unit: "writes" },
  DATASET_READS:                     { label: "Dataset reads",        unit: "reads"  },
  REQUEST_QUEUE_READS:               { label: "Request queue reads",  unit: "reads"  },
  REQUEST_QUEUE_WRITES:              { label: "Request queue writes", unit: "writes" },
  PROXY_RESIDENTIAL_TRANSFER_GBYTES: { label: "Residential proxy",   unit: "GB"     },
  PROXY_SERPS_TRANSFER_GBYTES:       { label: "SERP proxy",           unit: "GB"     },
  PROXY_DATACENTER_TRANSFER_GBYTES:  { label: "Datacenter proxy",    unit: "GB"     },
}

/**
 * Build CostItem rows from a run object.
 *
 * Priority:
 * 1. usageUsd present on run: subtotal = usageUsd[key]; unitCost = subtotal / quantity.
 * 2. caller-supplied prices map: unitCost = prices[key]; subtotal = unitCost * quantity.
 * 3. Neither available: return [] (CostItem requires both fields; inventing prices is unsafe).
 */
function buildCostItems(
  run: ApifyRun,
  prices?: Record<string, number>,
): CostItem[] {
  if (!run.usage) return []

  const usageUsd = run.usageUsd
  if (!usageUsd && !prices) return []

  return Object.entries(run.usage)
    .filter(([, qty]) => qty > 0)
    .flatMap(([key, quantity]) => {
      const meta     = APIFY_USAGE_META[key]
      const label    = meta?.label ?? key.replace(/_/g, " ").toLowerCase()
      const unit     = meta?.unit  ?? "units"

      let unitCost: number
      let subtotal: number

      if (usageUsd) {
        subtotal = usageUsd[key] ?? 0
        unitCost = quantity > 0 ? subtotal / quantity : 0
      } else {
        // prices is guaranteed non-null here (checked above)
        const price = prices![key]
        if (price == null) return []
        unitCost = price
        subtotal = parseFloat((quantity * price).toFixed(6))
      }

      return [{
        label,
        quantity,
        unit,
        unitCost,
        subtotal,
      }] satisfies CostItem[]
    })
}

function buildMeter(run: ApifyRun): CreditMeterProps | undefined {
  const used = run.stats?.computeUnits
  const opts = run.options
  if (used == null || !opts?.memoryMbytes || !opts?.timeoutSecs) return undefined

  const maxCU = (opts.memoryMbytes / 1024) * (opts.timeoutSecs / 3600)
  if (maxCU <= 0) return undefined

  return {
    used,
    total: maxCU,
    label: "Compute units",
    format: "units",
    unit: "CU",
  }
}

// ─── Public return type ──────────────────────────────────────────────────────

export interface ApifyRunResult {
  /** Run status value for RunStatusBadge. */
  status: RunStatus
  /** Timeline events for Timeline (started, finished). */
  timeline: TimelineEvent[]
  /** Crawl stats for CrawlProgress. */
  progress: CrawlStats
  /**
   * Itemized cost rows for CostBreakdown.
   * Empty when neither usageUsd nor options.prices is provided.
   */
  usage: CostItem[]
  /** Compute unit meter for CreditMeter (only when options.memoryMbytes and timeoutSecs are set). */
  meter?: CreditMeterProps
}

export interface FromApifyRunOptions {
  /**
   * Per-usage-key unit prices (USD). Used when usageUsd is absent from the run object.
   * Keys match the usage object keys (e.g. "ACTOR_COMPUTE_UNITS").
   */
  prices?: Record<string, number>
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Converts an Apify actor run object to component props.
 *
 * Cost items are built from run.usageUsd (present on Apify API v2 responses).
 * If usageUsd is absent, pass options.prices to supply unit costs yourself.
 * With neither, usage returns [].
 *
 * @example
 * ```tsx
 * import { fromApifyRun } from "@/lib/adapter-apify"
 * import { RunStatusBadge } from "@/components/ui/run-status-badge"
 * import { Timeline }       from "@/components/ui/timeline"
 * import { CrawlProgress }  from "@/components/ui/crawl-progress"
 * import { CostBreakdown }  from "@/components/ui/cost-breakdown"
 * import { CreditMeter }    from "@/components/ui/credit-meter"
 *
 * const { status, timeline, progress, usage, meter } = fromApifyRun(run)
 * return (
 *   <>
 *     <RunStatusBadge status={status} />
 *     <Timeline events={timeline} />
 *     <CrawlProgress stats={progress} />
 *     {usage.length > 0 && <CostBreakdown items={usage} />}
 *     {meter && <CreditMeter {...meter} />}
 *   </>
 * )
 * ```
 */
export function fromApifyRun(run: ApifyRun, options: FromApifyRunOptions = {}): ApifyRunResult {
  const status = toRunStatus(run.status)
  return {
    status,
    timeline: buildTimeline(run, status),
    progress: buildCrawlStats(run),
    usage:    buildCostItems(run, options.prices),
    meter:    buildMeter(run),
  }
}

/**
 * Converts an array of Apify run objects to rows for RunsTable.
 *
 * Note: `itemCount` defaults to 0 because the item count is stored on the
 * dataset, not the run. Enrich after fetching dataset stats if you need it.
 */
export function fromApifyRuns(runs: ApifyRun[]): Run[] {
  return runs.map((run, i) => {
    const start    = run.startedAt ? new Date(run.startedAt).getTime() : null
    const finish   = run.finishedAt ? new Date(run.finishedAt).getTime() : null
    const duration =
      run.stats?.durationMillis ??
      (start != null && finish != null ? finish - start : null)

    // actId is e.g. "apify~web-scraper"; normalise to "apify/web-scraper"
    const actorName = run.actId
      ? run.actId.replace("~", "/")
      : (run.id ?? `run-${i}`)

    const rawStatus = toRunStatus(run.status)

    return {
      id:         run.id ?? `run-${i}`,
      actorName,
      status:     toRunsTableStatus(rawStatus),
      startedAt:  run.startedAt ?? null,
      finishedAt: run.finishedAt ?? null,
      durationMs: duration,
      itemCount:  0,
      costUsd:    run.usageTotalUsd ?? 0,
    }
  })
}

/** Keys Apify appends to dataset items internally; always dropped. */
const APIFY_INTERNAL_KEY = /^#/

export interface FromApifyDatasetOptions {
  /**
   * Flatten nested objects one level deep.
   * Key `address.city` becomes the column `address.city`.
   * Default: false.
   */
  flatten?: boolean
}

/**
 * Converts an array of Apify dataset items to DatasetTable props.
 * Drops Apify-internal `#`-prefixed keys (`#debug`, `#error`, etc.).
 *
 * @example
 * ```tsx
 * const { data, columns } = fromApifyDataset(items)
 * return <DatasetTable data={data} columns={columns} />
 * ```
 */
export function fromApifyDataset(
  items: Record<string, unknown>[],
  options: FromApifyDatasetOptions = {},
): { data: Record<string, unknown>[]; columns: ColumnDef[] } {
  const { flatten = false } = options

  const data = items.map((item) => {
    const cleaned: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(item)) {
      if (APIFY_INTERNAL_KEY.test(k)) continue
      if (
        flatten &&
        v !== null &&
        typeof v === "object" &&
        !Array.isArray(v)
      ) {
        for (const [nk, nv] of Object.entries(v as Record<string, unknown>)) {
          cleaned[`${k}.${nk}`] = nv
        }
      } else {
        cleaned[k] = v
      }
    }
    return cleaned
  })

  // Collect column keys from first row to preserve insertion order
  const keySet = new Set<string>()
  for (const row of data) for (const k of Object.keys(row)) keySet.add(k)
  const columns: ColumnDef[] = Array.from(keySet).map((key) => ({ key }))

  return { data, columns }
}

/**
 * Converts an Apify actor input schema to a JSONSchema7 object for
 * InputSchemaForm. The Apify format is already a JSON Schema extension, so
 * this is a typed pass-through that preserves Apify-specific fields
 * (editor, sectionCaption, prefill) which InputSchemaForm understands.
 */
export function fromApifyInputSchema(schema: ApifyInputSchema): JSONSchema7 {
  return schema
}
