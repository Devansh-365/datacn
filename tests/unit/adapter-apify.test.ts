import { describe, expect, it } from "vitest"
import {
  fromApifyRun,
  fromApifyRuns,
  fromApifyDataset,
  fromApifyInputSchema,
  type ApifyRun,
} from "@/registry/datacn/lib/apify"

import apifyRunFixture from "@/content/fixtures/apify-run.json"
import datasetFixture  from "@/content/fixtures/dataset.json"
import inputSchemaFixture from "@/content/fixtures/input-schema.json"

// ─── fromApifyRun ─────────────────────────────────────────────────────────────

describe("fromApifyRun", () => {
  const run = apifyRunFixture as ApifyRun

  it("maps SUCCEEDED status correctly", () => {
    const { status } = fromApifyRun(run)
    expect(status).toBe("SUCCEEDED")
  })

  it("returns a timeline with started and finished events", () => {
    const { timeline } = fromApifyRun(run)
    expect(timeline.length).toBe(2)
    expect(timeline[0].id).toBe("started")
    expect(timeline[1].id).toBe("finished")
  })

  it("started event has status info", () => {
    const { timeline } = fromApifyRun(run)
    expect(timeline[0].status).toBe("info")
  })

  it("finished event has status success for SUCCEEDED run", () => {
    const { timeline } = fromApifyRun(run)
    expect(timeline[1].status).toBe("success")
  })

  it("finished event timestamp matches finishedAt", () => {
    const { timeline } = fromApifyRun(run)
    expect(timeline[1].timestamp).toBe(run.finishedAt)
  })

  it("includes compute units metadata on finished event", () => {
    const { timeline } = fromApifyRun(run)
    expect(timeline[1].metadata).toBeDefined()
    expect(timeline[1].metadata!["compute units"]).toBeTruthy()
  })

  it("maps crawler stats to CrawlStats progress", () => {
    const { progress } = fromApifyRun(run)
    expect(progress.handled).toBe(run.crawler?.requestsFinished)
    expect(progress.failed).toBe(run.crawler?.requestsFailed)
    expect(progress.retries).toBe(run.crawler?.requestsRetries)
    expect(progress.ratePerMinute).toBe(run.crawler?.requestsFinishedPerMinute)
    expect(progress.startedAt).toBe(run.startedAt)
  })

  it("sets total to handled + failed", () => {
    const { progress } = fromApifyRun(run)
    const expected = (run.crawler?.requestsFinished ?? 0) + (run.crawler?.requestsFailed ?? 0)
    expect(progress.total).toBe(expected)
  })

  // ── Cost items (usageUsd path) ──────────────────────────────────────────

  it("returns cost items when usageUsd is present", () => {
    const { usage } = fromApifyRun(run)
    expect(usage.length).toBeGreaterThan(0)
  })

  it("each cost item has required CostItem fields", () => {
    const { usage } = fromApifyRun(run)
    for (const item of usage) {
      expect(item.label).toBeTruthy()
      expect(typeof item.quantity).toBe("number")
      expect(typeof item.unitCost).toBe("number")
      expect(typeof item.subtotal).toBe("number")
      expect(item.unit).toBeTruthy()
    }
  })

  it("subtotal comes from usageUsd, not from invented pricing", () => {
    const { usage } = fromApifyRun(run)
    const cu = usage.find((i) => i.label === "Compute units")
    expect(cu).toBeDefined()
    // subtotal must equal usageUsd.ACTOR_COMPUTE_UNITS exactly
    expect(cu!.subtotal).toBe(run.usageUsd!.ACTOR_COMPUTE_UNITS)
  })

  it("unitCost is derived as subtotal / quantity", () => {
    const { usage } = fromApifyRun(run)
    for (const item of usage) {
      if (item.quantity > 0) {
        expect(item.unitCost).toBeCloseTo(item.subtotal / item.quantity, 10)
      }
    }
  })

  it("ACTOR_COMPUTE_UNITS maps to Compute units label", () => {
    const { usage } = fromApifyRun(run)
    const cu = usage.find((i) => i.label === "Compute units")
    expect(cu).toBeDefined()
    expect(cu!.quantity).toBe(run.usage?.ACTOR_COMPUTE_UNITS)
  })

  it("PROXY_RESIDENTIAL_TRANSFER_GBYTES maps to Residential proxy label with GB unit", () => {
    const { usage } = fromApifyRun(run)
    const proxy = usage.find((i) => i.label === "Residential proxy")
    expect(proxy).toBeDefined()
    expect(proxy!.unit).toBe("GB")
  })

  // ── options.prices fallback ───────────────────────────────────────────────

  it("returns cost items when usageUsd absent but prices supplied", () => {
    const noUsdRun: ApifyRun = { ...run, usageUsd: undefined }
    const { usage } = fromApifyRun(noUsdRun, {
      prices: { ACTOR_COMPUTE_UNITS: 0.4 },
    })
    const cu = usage.find((i) => i.label === "Compute units")
    expect(cu).toBeDefined()
    expect(cu!.unitCost).toBe(0.4)
    expect(cu!.subtotal).toBeCloseTo(0.4 * (run.usage?.ACTOR_COMPUTE_UNITS ?? 0), 5)
  })

  it("returns [] when neither usageUsd nor prices is supplied", () => {
    const noUsdRun: ApifyRun = { ...run, usageUsd: undefined }
    const { usage } = fromApifyRun(noUsdRun)
    expect(usage).toEqual([])
  })

  it("returns [] when usage is absent", () => {
    const { usage } = fromApifyRun({ ...run, usage: undefined, usageUsd: undefined })
    expect(usage).toEqual([])
  })

  // ── Meter ─────────────────────────────────────────────────────────────────

  it("includes meter when options.memoryMbytes and timeoutSecs are present", () => {
    const { meter } = fromApifyRun(run)
    expect(meter).toBeDefined()
    expect(meter!.used).toBe(run.stats?.computeUnits)
    expect(meter!.total).toBeGreaterThan(0)
    expect(meter!.total).toBe((run.options!.memoryMbytes! / 1024) * (run.options!.timeoutSecs! / 3600))
  })

  it("omits meter when options are absent", () => {
    const { meter } = fromApifyRun({ ...run, options: undefined })
    expect(meter).toBeUndefined()
  })

  // ── Edge cases ────────────────────────────────────────────────────────────

  it("handles RUNNING status with no finishedAt", () => {
    const runningRun: ApifyRun = {
      ...run,
      status: "RUNNING",
      finishedAt: null,
      statusMessage: "Crawling...",
    }
    const { status, timeline } = fromApifyRun(runningRun)
    expect(status).toBe("RUNNING")
    expect(timeline.length).toBe(1)
    expect(timeline[0].description).toBe("Crawling...")
  })

  it("handles FAILED status", () => {
    const failedRun: ApifyRun = {
      ...run,
      status: "FAILED",
      statusMessage: "Error: timeout",
    }
    const { status, timeline } = fromApifyRun(failedRun)
    expect(status).toBe("FAILED")
    expect(timeline[1].status).toBe("error")
    expect(timeline[1].description).toBe("Error: timeout")
  })

  it("handles unknown status gracefully", () => {
    const { status } = fromApifyRun({ ...run, status: "UNKNOWN_XYZ" })
    expect(status).toBe("READY")
  })

  it("handles run with no crawler block", () => {
    const { progress } = fromApifyRun({ ...run, crawler: undefined })
    expect(progress.handled).toBe(0)
    expect(progress.failed).toBe(0)
    expect(progress.total).toBeUndefined()
  })
})

// ─── fromApifyRuns ────────────────────────────────────────────────────────────

describe("fromApifyRuns", () => {
  const apifyRuns: ApifyRun[] = [
    apifyRunFixture as ApifyRun,
    {
      ...(apifyRunFixture as ApifyRun),
      id: "run2",
      actId: "my-org~product-scraper",
      status: "RUNNING",
      finishedAt: null,
      usageTotalUsd: 0.12,
    },
    {
      ...(apifyRunFixture as ApifyRun),
      id: "run3",
      status: "TIMING_OUT",
      usageTotalUsd: 0.05,
    },
  ]

  it("returns one Run row per input", () => {
    const rows = fromApifyRuns(apifyRuns)
    expect(rows.length).toBe(3)
  })

  it("maps actId with tilde to slash-separated actorName", () => {
    const rows = fromApifyRuns(apifyRuns)
    expect(rows[0].actorName).toBe("getascraper/product-scraper")
    expect(rows[1].actorName).toBe("my-org/product-scraper")
  })

  it("maps usageTotalUsd to costUsd", () => {
    const rows = fromApifyRuns(apifyRuns)
    expect(rows[0].costUsd).toBe(apifyRunFixture.usageTotalUsd)
    expect(rows[1].costUsd).toBe(0.12)
  })

  it("TIMING_OUT downgrades to TIMED_OUT for RunsTable", () => {
    const rows = fromApifyRuns(apifyRuns)
    expect(rows[2].status).toBe("TIMED_OUT")
  })

  it("sets finishedAt to null for RUNNING run", () => {
    const rows = fromApifyRuns(apifyRuns)
    expect(rows[1].finishedAt).toBeNull()
  })

  it("itemCount defaults to 0", () => {
    const rows = fromApifyRuns(apifyRuns)
    for (const row of rows) expect(row.itemCount).toBe(0)
  })

  it("handles empty array", () => {
    expect(fromApifyRuns([])).toEqual([])
  })
})

// ─── fromApifyDataset ─────────────────────────────────────────────────────────

describe("fromApifyDataset", () => {
  const rawItems = [
    { url: "https://a.com", title: "A", "#debug": "...", price: 10 },
    { url: "https://b.com", title: "B", "#error": "err", price: 20 },
    ...(datasetFixture as Record<string, unknown>[]),
  ]

  it("drops # prefixed keys", () => {
    const { data } = fromApifyDataset(rawItems)
    for (const row of data) {
      for (const key of Object.keys(row)) {
        expect(key.startsWith("#")).toBe(false)
      }
    }
  })

  it("preserves non-internal keys", () => {
    const { data } = fromApifyDataset(rawItems)
    expect(data[0].url).toBe("https://a.com")
    expect(data[0].price).toBe(10)
  })

  it("infers column keys from data", () => {
    const { columns } = fromApifyDataset(rawItems)
    const keys = columns.map((c) => c.key)
    expect(keys).toContain("url")
    expect(keys).toContain("title")
    expect(keys).not.toContain("#debug")
    expect(keys).not.toContain("#error")
  })

  it("handles dataset fixture without throwing", () => {
    const { data, columns } = fromApifyDataset(datasetFixture as Record<string, unknown>[])
    expect(data.length).toBe((datasetFixture as unknown[]).length)
    expect(columns.length).toBeGreaterThan(0)
  })

  it("flattens nested objects when flatten=true", () => {
    const items = [{ url: "https://a.com", meta: { status: 200, redirects: 0 } }]
    const { data, columns } = fromApifyDataset(items, { flatten: true })
    expect(data[0]["meta.status"]).toBe(200)
    expect(data[0]["meta.redirects"]).toBe(0)
    expect(data[0].meta).toBeUndefined()
    expect(columns.map((c) => c.key)).toContain("meta.status")
  })

  it("does not flatten arrays when flatten=true", () => {
    const items = [{ url: "https://a.com", tags: ["a", "b"] }]
    const { data } = fromApifyDataset(items, { flatten: true })
    expect(Array.isArray(data[0].tags)).toBe(true)
  })

  it("returns empty data and columns for empty input", () => {
    const { data, columns } = fromApifyDataset([])
    expect(data).toEqual([])
    expect(columns).toEqual([])
  })
})

// ─── fromApifyInputSchema ─────────────────────────────────────────────────────

describe("fromApifyInputSchema", () => {
  const schema = inputSchemaFixture as Parameters<typeof fromApifyInputSchema>[0]

  it("returns a JSONSchema7 with properties", () => {
    const result = fromApifyInputSchema(schema)
    expect(result.properties).toBeDefined()
  })

  it("preserves title", () => {
    const result = fromApifyInputSchema(schema)
    expect(result.title).toBe(schema.title)
  })

  it("preserves Apify-specific sectionCaption on properties", () => {
    const result = fromApifyInputSchema(schema)
    const props = result.properties ?? {}
    const hasSectionCaption = Object.values(props).some(
      (p) => "sectionCaption" in p
    )
    expect(hasSectionCaption).toBe(true)
  })

  it("preserves enum arrays on properties", () => {
    const result = fromApifyInputSchema(schema)
    const props = result.properties ?? {}
    const hasEnum = Object.values(props).some((p) => Array.isArray(p.enum))
    expect(hasEnum).toBe(true)
  })

  it("is a referentially transparent pass-through", () => {
    const result = fromApifyInputSchema(schema)
    expect(result).toBe(schema)
  })
})
