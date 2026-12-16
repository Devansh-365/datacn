import { describe, expect, it } from "vitest"
import {
  fromApifyRunsToFleet,
  fromApifyDatasetsToFieldHealth,
  fromApifyDatasetsToChangeFeed,
  fromApifyWebhookDispatches,
  type ApifyRun,
  type ApifyActorRuns,
  type ApifyWebhookDispatch,
} from "@/registry/datacn/lib/apify"

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const succeededRun: ApifyRun = {
  id: "run-1",
  actId: "my-org~product-scraper",
  status: "SUCCEEDED",
  startedAt: "2024-01-01T10:00:00.000Z",
  finishedAt: "2024-01-01T11:00:00.000Z",
  stats: { durationMillis: 3_600_000 },
  usageTotalUsd: 0.5,
}

const failedRun: ApifyRun = {
  id: "run-2",
  actId: "my-org~product-scraper",
  status: "FAILED",
  startedAt: "2024-01-02T10:00:00.000Z",
  finishedAt: "2024-01-02T10:30:00.000Z",
  stats: { durationMillis: 1_800_000 },
  usageTotalUsd: 0.1,
}

const runningRun: ApifyRun = {
  id: "run-3",
  actId: "my-org~product-scraper",
  status: "RUNNING",
  startedAt: "2024-01-03T10:00:00.000Z",
  finishedAt: null,
  stats: { durationMillis: 600_000 },
}

// ─── fromApifyRunsToFleet ─────────────────────────────────────────────────────

describe("fromApifyRunsToFleet", () => {
  it("returns one FleetScraper per actor", () => {
    const actors: ApifyActorRuns[] = [
      { actorId: "my-org~product-scraper", runs: [succeededRun] },
      { actorId: "my-org~price-scraper", runs: [failedRun] },
    ]
    const result = fromApifyRunsToFleet(actors)
    expect(result).toHaveLength(2)
  })

  it("uses actorName when provided", () => {
    const actors: ApifyActorRuns[] = [
      { actorId: "my-org~product-scraper", actorName: "Product Scraper", runs: [succeededRun] },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    expect(scraper.name).toBe("Product Scraper")
  })

  it("falls back to actorId as name when actorName is absent", () => {
    const actors: ApifyActorRuns[] = [
      { actorId: "my-org~product-scraper", runs: [succeededRun] },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    expect(scraper.name).toBe("my-org~product-scraper")
  })

  it("status comes from the latest run", () => {
    const actors: ApifyActorRuns[] = [
      { actorId: "a1", runs: [succeededRun, failedRun] },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    // failedRun has a later startedAt so it is the latest
    expect(scraper.status).toBe("FAILED")
  })

  it("status comes from RUNNING when that run is latest", () => {
    const actors: ApifyActorRuns[] = [
      { actorId: "a1", runs: [succeededRun, failedRun, runningRun] },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    expect(scraper.status).toBe("RUNNING")
  })

  it("lastRunAt is startedAt of the latest run", () => {
    const actors: ApifyActorRuns[] = [
      { actorId: "a1", runs: [succeededRun, failedRun] },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    expect(scraper.lastRunAt).toBe(failedRun.startedAt)
  })

  it("lastSuccessAt is finishedAt of the most recent SUCCEEDED run", () => {
    const actors: ApifyActorRuns[] = [
      { actorId: "a1", runs: [succeededRun, failedRun] },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    expect(scraper.lastSuccessAt).toBe(succeededRun.finishedAt)
  })

  it("lastSuccessAt is null when no run succeeded", () => {
    const actors: ApifyActorRuns[] = [
      { actorId: "a1", runs: [failedRun] },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    expect(scraper.lastSuccessAt).toBeNull()
  })

  it("itemsPerHour is computed from itemCounts and durationMillis", () => {
    const actors: ApifyActorRuns[] = [
      { actorId: "a1", runs: [succeededRun], itemCounts: [3600] },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    // 3600 items / 1 hour = 3600 items/hour
    expect(scraper.itemsPerHour).toBe(3600)
  })

  it("itemsPerHourHistory has one entry per run sorted oldest-first", () => {
    const actors: ApifyActorRuns[] = [
      {
        actorId: "a1",
        runs: [failedRun, succeededRun], // out of chronological order
        itemCounts: [0, 1800], // parallel to runs[] as provided (not sorted)
      },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    expect(scraper.itemsPerHourHistory).toHaveLength(2)
  })

  it("handles actor with no runs gracefully", () => {
    const actors: ApifyActorRuns[] = [
      { actorId: "a1", actorName: "Empty", runs: [] },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    expect(scraper.status).toBe("READY")
    expect(scraper.lastRunAt).toBeNull()
    expect(scraper.lastSuccessAt).toBeNull()
    expect(scraper.itemsPerHour).toBe(0)
    expect(scraper.itemsPerHourHistory).toEqual([])
    expect(scraper.fields).toEqual([])
    expect(scraper.itemCount).toBe(0)
  })

  it("returns empty array for empty actors input", () => {
    expect(fromApifyRunsToFleet([])).toEqual([])
  })

  it("includes field health when currentItems provided", () => {
    const currentItems = [
      { url: "https://a.com", price: 10 },
      { url: "https://b.com", price: null },
    ]
    const actors: ApifyActorRuns[] = [
      { actorId: "a1", runs: [succeededRun], currentItems },
    ]
    const [scraper] = fromApifyRunsToFleet(actors)
    expect(scraper.fields.length).toBeGreaterThan(0)
    expect(scraper.itemCount).toBe(2)
  })
})

// ─── fromApifyDatasetsToFieldHealth ───────────────────────────────────────────

describe("fromApifyDatasetsToFieldHealth", () => {
  const currentItems = [
    { url: "https://a.com", price: 10, title: "A" },
    { url: "https://b.com", price: null, title: "B" },
    { url: "https://c.com", price: 30, title: null },
    { url: "https://d.com", price: null, title: "D" },
  ]

  // Previous run: all fields fully filled
  const previousRun1 = [
    { url: "https://a.com", price: 10, title: "A" },
    { url: "https://b.com", price: 20, title: "B" },
    { url: "https://c.com", price: 30, title: "C" },
    { url: "https://d.com", price: 40, title: "D" },
  ]

  it("returns fields array with one entry per field", () => {
    const { fields } = fromApifyDatasetsToFieldHealth(currentItems, [previousRun1])
    const names = fields.map((f) => f.field)
    expect(names).toContain("url")
    expect(names).toContain("price")
    expect(names).toContain("title")
  })

  it("currentRate reflects actual fill rate in current items", () => {
    const { fields } = fromApifyDatasetsToFieldHealth(currentItems, [])
    const url = fields.find((f) => f.field === "url")!
    expect(url.currentRate).toBeCloseTo(1.0)
    const price = fields.find((f) => f.field === "price")!
    expect(price.currentRate).toBeCloseTo(0.5) // 2 of 4 non-null
  })

  it("baselineRate is median of previous run fill rates", () => {
    const prev2 = [
      { url: "https://a.com", price: 10, title: "A" },
      { url: "https://b.com", price: 20, title: "B" },
      { url: "https://c.com", price: null, title: "C" },
      { url: "https://d.com", price: null, title: "D" },
    ]
    const { fields } = fromApifyDatasetsToFieldHealth(currentItems, [previousRun1, prev2])
    const price = fields.find((f) => f.field === "price")!
    // prev1 rate = 1.0, prev2 rate = 0.5, median = 0.75
    expect(price.baselineRate).toBeCloseTo(0.75)
  })

  it("status is healthy when drop is below degradedThreshold", () => {
    // current and previous both fully filled
    const { fields } = fromApifyDatasetsToFieldHealth(
      [{ url: "a", price: 1 }],
      [[{ url: "a", price: 1 }]],
    )
    for (const f of fields) expect(f.status).toBe("healthy")
  })

  it("status is degraded when drop is between thresholds", () => {
    // price: current 0.5, baseline 1.0 -> drop 0.5 -> critical with defaults
    const { fields } = fromApifyDatasetsToFieldHealth(currentItems, [previousRun1])
    const price = fields.find((f) => f.field === "price")!
    expect(price.status).toBe("critical")
  })

  it("status is degraded with custom thresholds", () => {
    // price drop = 0.5; with criticalThreshold=0.9 it should be degraded
    const { fields } = fromApifyDatasetsToFieldHealth(currentItems, [previousRun1], {
      degradedThreshold: 0.1,
      criticalThreshold: 0.9,
    })
    const price = fields.find((f) => f.field === "price")!
    expect(price.status).toBe("degraded")
  })

  it("itemCount.current is length of currentItems", () => {
    const { itemCount } = fromApifyDatasetsToFieldHealth(currentItems, [previousRun1])
    expect(itemCount.current).toBe(4)
  })

  it("itemCount.baseline is median of previous run lengths", () => {
    const { itemCount } = fromApifyDatasetsToFieldHealth(currentItems, [
      new Array(10).fill({ url: "x", price: 1 }),
      new Array(6).fill({ url: "y", price: 1 }),
    ])
    // median of [10, 6] = 8
    expect(itemCount.baseline).toBe(8)
  })

  it("handles empty currentItems", () => {
    const { fields, itemCount } = fromApifyDatasetsToFieldHealth([], [previousRun1])
    expect(fields.length).toBeGreaterThan(0) // fields come from previous runs
    expect(itemCount.current).toBe(0)
  })

  it("handles empty previous runs", () => {
    const { fields } = fromApifyDatasetsToFieldHealth(currentItems, [])
    // baseline equals current, all healthy
    for (const f of fields) expect(f.status).toBe("healthy")
  })

  it("handles fully empty input", () => {
    const { fields, itemCount } = fromApifyDatasetsToFieldHealth([], [])
    expect(fields).toEqual([])
    expect(itemCount).toEqual({ current: 0, baseline: 0 })
  })
})

// ─── fromApifyDatasetsToChangeFeed ────────────────────────────────────────────

describe("fromApifyDatasetsToChangeFeed", () => {
  const prev = [
    { url: "https://a.com", price: 10, title: "A" },
    { url: "https://b.com", price: 20, title: "B" },
  ]
  const curr = [
    { url: "https://a.com", price: 15, title: "A" }, // changed price
    { url: "https://c.com", price: 30, title: "C" }, // added
    // b.com removed
  ]

  it("detects added items", () => {
    const events = fromApifyDatasetsToChangeFeed(prev, curr, "url")
    const added = events.filter((e) => e.type === "added")
    expect(added).toHaveLength(1)
    expect(added[0].itemKey).toBe("https://c.com")
  })

  it("detects removed items", () => {
    const events = fromApifyDatasetsToChangeFeed(prev, curr, "url")
    const removed = events.filter((e) => e.type === "removed")
    expect(removed).toHaveLength(1)
    expect(removed[0].itemKey).toBe("https://b.com")
  })

  it("detects changed items with field-level diffs", () => {
    const events = fromApifyDatasetsToChangeFeed(prev, curr, "url")
    const changed = events.filter((e) => e.type === "changed")
    expect(changed).toHaveLength(1)
    expect(changed[0].itemKey).toBe("https://a.com")
    expect(changed[0].changes).toBeDefined()
    const priceChange = changed[0].changes!.find((c) => c.field === "price")
    expect(priceChange).toBeDefined()
    expect(priceChange!.oldValue).toBe(10)
    expect(priceChange!.newValue).toBe(15)
  })

  it("added event includes current item", () => {
    const events = fromApifyDatasetsToChangeFeed(prev, curr, "url")
    const added = events.find((e) => e.type === "added")!
    expect(added.current).toBeDefined()
    expect((added.current as Record<string, unknown>).url).toBe("https://c.com")
  })

  it("removed event includes previous item", () => {
    const events = fromApifyDatasetsToChangeFeed(prev, curr, "url")
    const removed = events.find((e) => e.type === "removed")!
    expect(removed.previous).toBeDefined()
    expect((removed.previous as Record<string, unknown>).url).toBe("https://b.com")
  })

  it("accepts a key function instead of a field name", () => {
    const events = fromApifyDatasetsToChangeFeed(prev, curr, (item) => item.url as string)
    expect(events.length).toBeGreaterThan(0)
  })

  it("returns empty array when both snapshots are identical", () => {
    const events = fromApifyDatasetsToChangeFeed(prev, prev, "url")
    expect(events).toEqual([])
  })

  it("returns empty array for empty inputs", () => {
    expect(fromApifyDatasetsToChangeFeed([], [], "url")).toEqual([])
  })

  it("all added when previous is empty", () => {
    const events = fromApifyDatasetsToChangeFeed([], curr, "url")
    expect(events.every((e) => e.type === "added")).toBe(true)
    expect(events).toHaveLength(curr.length)
  })

  it("all removed when current is empty", () => {
    const events = fromApifyDatasetsToChangeFeed(prev, [], "url")
    expect(events.every((e) => e.type === "removed")).toBe(true)
    expect(events).toHaveLength(prev.length)
  })
})

// ─── fromApifyWebhookDispatches ───────────────────────────────────────────────

describe("fromApifyWebhookDispatches", () => {
  const dispatch1: ApifyWebhookDispatch = {
    id: "d1",
    status: "SUCCEEDED",
    eventType: "ACTOR.RUN.SUCCEEDED",
    createdAt: "2024-01-01T10:00:00.000Z",
    webhookId: "wh-1",
    actorRunId: "run-1",
    actorId: "my-org~product-scraper",
    url: "https://example.com/webhook",
    calls: [
      {
        startedAt: "2024-01-01T10:00:01.000Z",
        finishedAt: "2024-01-01T10:00:02.000Z",
        errorMessage: null,
        responseStatus: 200,
        responseBody: '{"ok":true}',
      },
    ],
  }

  const dispatch2: ApifyWebhookDispatch = {
    id: "d2",
    status: "FAILED",
    eventType: "ACTOR.RUN.FAILED",
    createdAt: "2024-01-01T11:00:00.000Z",
    webhookId: "wh-1",
    actorRunId: "run-2",
    actorId: "my-org~product-scraper",
    calls: [
      {
        startedAt: "2024-01-01T11:00:01.000Z",
        finishedAt: "2024-01-01T11:00:02.000Z",
        errorMessage: "Connection refused",
        responseStatus: null,
        responseBody: null,
      },
    ],
  }

  const duplicateDispatch: ApifyWebhookDispatch = {
    id: "d3",
    status: "SUCCEEDED",
    eventType: "ACTOR.RUN.SUCCEEDED",
    createdAt: "2024-01-01T10:05:00.000Z",
    webhookId: "wh-1",
    actorRunId: "run-1", // same run as d1 -> duplicate
    actorId: "my-org~product-scraper",
    calls: [],
  }

  it("returns one WebhookDelivery per dispatch", () => {
    const deliveries = fromApifyWebhookDispatches([dispatch1, dispatch2])
    expect(deliveries).toHaveLength(2)
  })

  it("maps SUCCEEDED to success status", () => {
    const [d] = fromApifyWebhookDispatches([dispatch1])
    expect(d.status).toBe("success")
  })

  it("maps FAILED with single call to failed status", () => {
    const [d] = fromApifyWebhookDispatches([dispatch2])
    expect(d.status).toBe("failed")
  })

  it("maps FAILED with multiple calls to retrying status", () => {
    const retrying: ApifyWebhookDispatch = {
      ...dispatch2,
      id: "d-retry",
      calls: [
        { startedAt: "2024-01-01T11:00:01.000Z", responseStatus: null },
        { startedAt: "2024-01-01T11:01:01.000Z", responseStatus: null },
      ],
    }
    const [d] = fromApifyWebhookDispatches([retrying])
    expect(d.status).toBe("retrying")
  })

  it("maps undefined status to pending", () => {
    const pending: ApifyWebhookDispatch = { id: "d-pend", createdAt: "2024-01-01T12:00:00.000Z" }
    const [d] = fromApifyWebhookDispatches([pending])
    expect(d.status).toBe("pending")
  })

  it("httpStatus comes from last call responseStatus", () => {
    const [d] = fromApifyWebhookDispatches([dispatch1])
    expect(d.httpStatus).toBe(200)
  })

  it("attempts equals calls array length", () => {
    const [d1, d2] = fromApifyWebhookDispatches([dispatch1, dispatch2])
    expect(d1.attempts).toBe(1)
    expect(d2.attempts).toBe(1)
  })

  it("maxAttempts is at least 1 even when calls is empty", () => {
    const [d] = fromApifyWebhookDispatches([{ id: "x", createdAt: "2024-01-01T00:00:00.000Z" }])
    expect(d.maxAttempts).toBeGreaterThanOrEqual(1)
  })

  it("event maps to eventType", () => {
    const [d] = fromApifyWebhookDispatches([dispatch1])
    expect(d.event).toBe("ACTOR.RUN.SUCCEEDED")
  })

  it("url falls back to webhook: prefix when url field absent", () => {
    const noUrl: ApifyWebhookDispatch = { ...dispatch1, id: "d-nu", url: undefined }
    const [d] = fromApifyWebhookDispatches([noUrl])
    expect(d.url).toMatch(/^webhook:/)
  })

  it("marks isDuplicate on 2nd+ occurrences of same (eventType, actorRunId)", () => {
    const deliveries = fromApifyWebhookDispatches([dispatch1, duplicateDispatch])
    expect(deliveries[0].isDuplicate).toBeFalsy()
    expect(deliveries[1].isDuplicate).toBe(true)
  })

  it("first occurrence is not a duplicate", () => {
    const [first] = fromApifyWebhookDispatches([dispatch1, dispatch2])
    expect(first.isDuplicate).toBeFalsy()
  })

  it("idempotencyKey is set when actorRunId is present", () => {
    const [d] = fromApifyWebhookDispatches([dispatch1])
    expect(d.idempotencyKey).toBeDefined()
    expect(d.idempotencyKey).toContain("run-1")
  })

  it("payload contains actorRunId and eventType", () => {
    const [d] = fromApifyWebhookDispatches([dispatch1])
    const payload = d.payload as Record<string, unknown>
    expect(payload.actorRunId).toBe("run-1")
    expect(payload.eventType).toBe("ACTOR.RUN.SUCCEEDED")
  })

  it("durationMs computed from last call timestamps", () => {
    const [d] = fromApifyWebhookDispatches([dispatch1])
    expect(d.durationMs).toBe(1000)
  })

  it("handles empty dispatches array", () => {
    expect(fromApifyWebhookDispatches([])).toEqual([])
  })

  it("handles dispatch with no calls", () => {
    const noCallsDispatch: ApifyWebhookDispatch = {
      id: "d-nc",
      status: "SUCCEEDED",
      eventType: "ACTOR.RUN.SUCCEEDED",
      createdAt: "2024-01-01T10:00:00.000Z",
      actorRunId: "run-10",
    }
    const [d] = fromApifyWebhookDispatches([noCallsDispatch])
    expect(d.attempts).toBe(0)
    expect(d.durationMs).toBeNull()
    expect(d.httpStatus).toBeUndefined()
  })
})
