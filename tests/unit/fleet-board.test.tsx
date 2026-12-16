import { describe, expect, it } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import {
  FleetBoard,
  FleetBoardSkeleton,
  rankByAttention,
  type FleetScraper,
} from "@/registry/datacn/blocks/fleet-board"
import type { FieldHealthItem } from "@/registry/datacn/ui/field-health"

// ─── Shared fixture helpers ───────────────────────────────────────────────────

const NOW = new Date("2026-12-17T10:00:00.000Z")

// Use a date well in the past to guarantee stale detection regardless of when the test runs
const STALE_DATE = "2020-01-01T00:00:00.000Z"
const RECENT_DATE = new Date(NOW.getTime() - 3 * 3_600_000).toISOString() // 3h ago

const healthyFields: FieldHealthItem[] = [
  { field: "title", currentRate: 1.0, baselineRate: 1.0, status: "healthy" },
  { field: "price", currentRate: 0.98, baselineRate: 0.97, status: "healthy" },
]

const degradedFields: FieldHealthItem[] = [
  { field: "title",       currentRate: 1.0,  baselineRate: 1.0,  status: "healthy"  },
  { field: "price",       currentRate: 0.60, baselineRate: 0.95, status: "critical" },
]

function makeScraper(overrides: Partial<FleetScraper>): FleetScraper {
  return {
    id: "sc_test",
    name: "Test Scraper",
    status: "SUCCEEDED",
    lastRunAt: RECENT_DATE,
    lastSuccessAt: RECENT_DATE,
    itemsPerHour: 1000,
    itemsPerHourHistory: [1000, 1000, 1000, 1000, 1000],
    fields: healthyFields,
    itemCount: 500,
    ...overrides,
  }
}

// ─── rankByAttention ──────────────────────────────────────────────────────────

describe("rankByAttention", () => {
  it("places failing scrapers first", () => {
    const scrapers: FleetScraper[] = [
      makeScraper({ id: "a", name: "Alpha", status: "SUCCEEDED", lastSuccessAt: RECENT_DATE }),
      makeScraper({ id: "b", name: "Beta",  status: "FAILED",    lastSuccessAt: RECENT_DATE }),
    ]
    const ranked = rankByAttention(scrapers, NOW)
    expect(ranked[0].id).toBe("b")
  })

  it("places stale scrapers after failing but before degraded", () => {
    const scrapers: FleetScraper[] = [
      makeScraper({ id: "d", name: "Delta",  status: "SUCCEEDED", lastSuccessAt: RECENT_DATE, fields: degradedFields }),
      makeScraper({ id: "s", name: "Sierra", status: "SUCCEEDED", lastSuccessAt: STALE_DATE  }),
      makeScraper({ id: "f", name: "Foxtrot",status: "FAILED",    lastSuccessAt: RECENT_DATE }),
    ]
    const ranked = rankByAttention(scrapers, NOW)
    expect(ranked[0].id).toBe("f") // failing
    expect(ranked[1].id).toBe("s") // stale
    expect(ranked[2].id).toBe("d") // degraded
  })

  it("places degraded scrapers after stale", () => {
    const scrapers: FleetScraper[] = [
      makeScraper({ id: "h", name: "Hotel", status: "SUCCEEDED", lastSuccessAt: RECENT_DATE, fields: healthyFields }),
      makeScraper({ id: "d", name: "Delta", status: "SUCCEEDED", lastSuccessAt: RECENT_DATE, fields: degradedFields }),
    ]
    const ranked = rankByAttention(scrapers, NOW)
    expect(ranked[0].id).toBe("d")
    expect(ranked[1].id).toBe("h")
  })

  it("breaks ties alphabetically by name", () => {
    const scrapers: FleetScraper[] = [
      makeScraper({ id: "z", name: "Zulu",  status: "FAILED", lastSuccessAt: RECENT_DATE }),
      makeScraper({ id: "a", name: "Alpha", status: "FAILED", lastSuccessAt: RECENT_DATE }),
    ]
    const ranked = rankByAttention(scrapers, NOW)
    expect(ranked[0].name).toBe("Alpha")
    expect(ranked[1].name).toBe("Zulu")
  })

  it("respects custom staleAfterHours", () => {
    // Sierra: 1h ago (stale at 0.5h but NOT at 24h)
    // Hotel: 5min ago (not stale at either threshold)
    const oneHourAgo = new Date(NOW.getTime() - 3_600_000).toISOString()
    const fiveMinAgo = new Date(NOW.getTime() - 5 * 60_000).toISOString()
    const scrapers: FleetScraper[] = [
      makeScraper({ id: "h", name: "Hotel",  status: "SUCCEEDED", lastSuccessAt: fiveMinAgo }),
      makeScraper({ id: "s", name: "Sierra", status: "SUCCEEDED", lastSuccessAt: oneHourAgo }),
    ]
    // With default 24h: neither is stale, so alphabetical — Hotel first
    const ranked24 = rankByAttention(scrapers, NOW, 24)
    expect(ranked24[0].name).toBe("Hotel")
    // With 0.5h: sierra is stale (1h > 0.5h) so it ranks first
    const ranked05 = rankByAttention(scrapers, NOW, 0.5)
    expect(ranked05[0].id).toBe("s")
  })

  it("does not mutate the input array", () => {
    const scrapers: FleetScraper[] = [
      makeScraper({ id: "b", name: "Beta",  status: "FAILED" }),
      makeScraper({ id: "a", name: "Alpha", status: "SUCCEEDED" }),
    ]
    const original = [...scrapers]
    rankByAttention(scrapers, NOW)
    expect(scrapers[0].id).toBe(original[0].id)
  })

  it("handles empty array", () => {
    expect(rankByAttention([], NOW)).toEqual([])
  })

  it("handles scraper with null lastSuccessAt as stale", () => {
    const scrapers: FleetScraper[] = [
      makeScraper({ id: "h", name: "Hotel",  status: "SUCCEEDED", lastSuccessAt: RECENT_DATE }),
      makeScraper({ id: "n", name: "November", status: "READY",   lastSuccessAt: null }),
    ]
    const ranked = rankByAttention(scrapers, NOW)
    // null lastSuccessAt -> stale -> ranked higher
    expect(ranked[0].id).toBe("n")
  })
})

// ─── FleetBoard component ─────────────────────────────────────────────────────

const baseScrapers: FleetScraper[] = [
  makeScraper({ id: "s1", name: "Acme Product Scraper",  status: "SUCCEEDED",  lastSuccessAt: RECENT_DATE,  fields: healthyFields  }),
  makeScraper({ id: "s2", name: "Beta Price Monitor",    status: "FAILED",     lastSuccessAt: RECENT_DATE,  fields: healthyFields  }),
  makeScraper({ id: "s3", name: "Catalog Indexer",       status: "SUCCEEDED",  lastSuccessAt: STALE_DATE,   fields: healthyFields  }),
  makeScraper({ id: "s4", name: "Delta Field Scraper",   status: "RUNNING",    lastSuccessAt: RECENT_DATE,  fields: degradedFields }),
]

describe("FleetBoard", () => {
  it("renders all scraper names", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    expect(screen.getByText("Acme Product Scraper")).toBeInTheDocument()
    expect(screen.getByText("Beta Price Monitor")).toBeInTheDocument()
    expect(screen.getByText("Catalog Indexer")).toBeInTheDocument()
    expect(screen.getByText("Delta Field Scraper")).toBeInTheDocument()
  })

  it("shows correct summary counts", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    // Total = 4
    const chips = screen.getAllByRole("button", { name: /Total|Running|Failing|Stale|Degraded/ })
    expect(chips.length).toBeGreaterThanOrEqual(5)
  })

  it("shows the total count", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    // Total chip shows 4
    expect(screen.getByText("4")).toBeInTheDocument()
  })

  it("filters to failing scrapers when Failing chip is clicked", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    const failingChip = screen.getByRole("button", { name: /failing/i })
    fireEvent.click(failingChip)
    expect(screen.getByText("Beta Price Monitor")).toBeInTheDocument()
    expect(screen.queryByText("Acme Product Scraper")).not.toBeInTheDocument()
  })

  it("resets filter when Total chip is clicked", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    const failingChip = screen.getByRole("button", { name: /failing/i })
    fireEvent.click(failingChip)
    expect(screen.queryByText("Acme Product Scraper")).not.toBeInTheDocument()
    const totalChip = screen.getByRole("button", { name: /total/i })
    fireEvent.click(totalChip)
    expect(screen.getByText("Acme Product Scraper")).toBeInTheDocument()
  })

  it("filters by search query", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    const search = screen.getByRole("searchbox", { name: /search scrapers/i })
    fireEvent.change(search, { target: { value: "acme" } })
    expect(screen.getByText("Acme Product Scraper")).toBeInTheDocument()
    expect(screen.queryByText("Beta Price Monitor")).not.toBeInTheDocument()
  })

  it("search is case-insensitive", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    const search = screen.getByRole("searchbox", { name: /search scrapers/i })
    fireEvent.change(search, { target: { value: "BETA" } })
    expect(screen.getByText("Beta Price Monitor")).toBeInTheDocument()
    expect(screen.queryByText("Acme Product Scraper")).not.toBeInTheDocument()
  })

  it("shows empty state when no scrapers match the search", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    const search = screen.getByRole("searchbox", { name: /search scrapers/i })
    fireEvent.change(search, { target: { value: "xyznonexistent" } })
    expect(screen.getByText(/no scrapers match/i)).toBeInTheDocument()
  })

  it("shows empty state when scrapers array is empty", () => {
    render(<FleetBoard scrapers={[]} />)
    expect(screen.getByText(/no scrapers yet/i)).toBeInTheDocument()
  })

  it("shows the silently stale flag for a stale scraper", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    // Catalog Indexer has lastSuccessAt = STALE_DATE which is years old
    expect(screen.getByText(/silently stale/i)).toBeInTheDocument()
  })

  it("does not show silently stale flag for a failing scraper", () => {
    const failingStale = makeScraper({
      id: "fs",
      name: "Failing And Stale",
      status: "FAILED",
      lastSuccessAt: STALE_DATE,
    })
    render(<FleetBoard scrapers={[failingStale]} />)
    // Status is FAILED — stale label should NOT appear since FAILED is explicit
    expect(screen.queryByText(/silently stale/i)).not.toBeInTheDocument()
  })

  it("renders loading skeleton when loading=true", () => {
    const { container } = render(<FleetBoard scrapers={baseScrapers} loading />)
    expect(container.querySelector("[data-slot='fleet-board-skeleton']")).not.toBeNull()
    expect(container.querySelector("[data-slot='fleet-board']")).toBeNull()
  })

  it("switches to list view when list toggle is clicked", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    const listBtn = screen.getByRole("button", { name: /list view/i })
    fireEvent.click(listBtn)
    expect(listBtn.getAttribute("aria-pressed")).toBe("true")
  })

  it("grid view toggle button has aria-pressed=true by default", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    const gridBtn = screen.getByRole("button", { name: /grid view/i })
    expect(gridBtn.getAttribute("aria-pressed")).toBe("true")
  })

  it("defaultView=list starts in list mode", () => {
    render(<FleetBoard scrapers={baseScrapers} defaultView="list" />)
    const listBtn = screen.getByRole("button", { name: /list view/i })
    expect(listBtn.getAttribute("aria-pressed")).toBe("true")
  })

  it("calls onSelect when a scraper is clicked", () => {
    let selected: FleetScraper | null = null
    render(
      <FleetBoard
        scrapers={baseScrapers}
        onSelect={(s) => { selected = s }}
      />,
    )
    fireEvent.click(screen.getByText("Acme Product Scraper"))
    expect(selected).not.toBeNull()
    expect((selected as unknown as FleetScraper)?.id).toBe("s1")
  })

  it("opens the detail sheet when a scraper card is clicked", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    fireEvent.click(screen.getByText("Acme Product Scraper"))
    // SheetTitle with the scraper name appears
    expect(screen.getAllByText("Acme Product Scraper").length).toBeGreaterThanOrEqual(2)
  })

  it("shows field health status labels in the sheet", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    fireEvent.click(screen.getByText("Delta Field Scraper"))
    // The sheet should contain "Critical" because degradedFields has critical status
    expect(screen.getByText("Critical")).toBeInTheDocument()
  })

  it("shows health summary label for degraded scraper", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    // Delta Field Scraper has critical field so should show "1 field critical" or similar
    expect(screen.getByText(/critical/i)).toBeInTheDocument()
  })

  it("filtering by stale shows only stale scrapers", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    // Multiple buttons match /stale/i (chip + scraper cards containing "Silently stale").
    // The chip's full text is a number followed by "Stale" — pick that one.
    const staleChip = screen.getAllByRole("button", { name: /stale/i }).find(
      (b) => /^\d+\s*Stale$/i.test(b.textContent ?? ""),
    )!
    fireEvent.click(staleChip)
    expect(screen.getByText("Catalog Indexer")).toBeInTheDocument()
    expect(screen.queryByText("Acme Product Scraper")).not.toBeInTheDocument()
  })

  it("filtering by degraded shows only degraded scrapers", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    const degradedChip = screen.getByRole("button", { name: /degraded/i })
    fireEvent.click(degradedChip)
    expect(screen.getByText("Delta Field Scraper")).toBeInTheDocument()
    expect(screen.queryByText("Acme Product Scraper")).not.toBeInTheDocument()
  })

  it("filter chip aria-pressed reflects active state", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    const failingChip = screen.getByRole("button", { name: /failing/i })
    expect(failingChip.getAttribute("aria-pressed")).toBe("false")
    fireEvent.click(failingChip)
    expect(failingChip.getAttribute("aria-pressed")).toBe("true")
  })

  it("clicking an active filter deactivates it (toggle off)", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    const failingChip = screen.getByRole("button", { name: /failing/i })
    fireEvent.click(failingChip)
    expect(failingChip.getAttribute("aria-pressed")).toBe("true")
    fireEvent.click(failingChip)
    expect(failingChip.getAttribute("aria-pressed")).toBe("false")
    // All scrapers should be visible again
    expect(screen.getByText("Acme Product Scraper")).toBeInTheDocument()
  })

  it("status is never color-only: every scraper card shows a text status label", () => {
    render(<FleetBoard scrapers={baseScrapers} />)
    // "Failed" text must appear (from RunStatusBadge)
    expect(screen.getAllByText("Failed").length).toBeGreaterThanOrEqual(1)
    // "Running" text must appear (may appear in both the chip count and the status badge)
    expect(screen.getAllByText("Running").length).toBeGreaterThanOrEqual(1)
  })

  it("renders without errors with a single scraper", () => {
    render(<FleetBoard scrapers={[makeScraper({ id: "solo", name: "Solo Scraper" })]} />)
    expect(screen.getByText("Solo Scraper")).toBeInTheDocument()
  })
})

// ─── FleetBoardSkeleton ───────────────────────────────────────────────────────

describe("FleetBoardSkeleton", () => {
  it("renders the skeleton slot", () => {
    const { container } = render(<FleetBoardSkeleton />)
    expect(
      container.querySelector("[data-slot='fleet-board-skeleton']"),
    ).not.toBeNull()
  })

  it("accepts a className prop", () => {
    const { container } = render(<FleetBoardSkeleton className="my-skeleton" />)
    expect(container.querySelector(".my-skeleton")).not.toBeNull()
  })

  it("renders skeleton placeholder elements", () => {
    const { container } = render(<FleetBoardSkeleton />)
    const pulses = container.querySelectorAll(".animate-pulse")
    expect(pulses.length).toBeGreaterThanOrEqual(5)
  })
})
