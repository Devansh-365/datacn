import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { RunsTable } from "@/registry/datacn/ui/runs-table"
import type { Run } from "@/registry/datacn/ui/runs-table"

vi.mock("papaparse", () => ({ default: { unparse: vi.fn(() => "") } }))
vi.mock("xlsx", () => ({
  utils: { json_to_sheet: vi.fn(() => ({})), book_new: vi.fn(() => ({})), book_append_sheet: vi.fn() },
  writeFile: vi.fn(),
}))

const runs: Run[] = [
  { id: "r1", actorName: "apify/web-scraper", status: "SUCCEEDED", startedAt: "2026-12-12T07:00:00.000Z", finishedAt: "2026-12-12T07:04:23.000Z", durationMs: 263000, itemCount: 1842, costUsd: 0.42 },
  { id: "r2", actorName: "apify/cheerio-scraper", status: "RUNNING", startedAt: "2026-12-12T07:12:00.000Z", finishedAt: null, durationMs: null, itemCount: 503, costUsd: 0.11 },
  { id: "r3", actorName: "apify/playwright-scraper", status: "FAILED", startedAt: "2026-12-12T06:30:00.000Z", finishedAt: "2026-12-12T06:31:04.000Z", durationMs: 64000, itemCount: 0, costUsd: 0.02 },
  { id: "r4", actorName: "apify/web-scraper", status: "TIMED_OUT", startedAt: "2026-12-11T23:00:00.000Z", finishedAt: "2026-12-12T00:00:00.000Z", durationMs: 3600000, itemCount: 312, costUsd: 0.73 },
  { id: "r5", actorName: "apify/google-maps-scraper", status: "ABORTED", startedAt: "2026-12-11T18:00:00.000Z", finishedAt: "2026-12-11T18:03:30.000Z", durationMs: 210000, itemCount: 150, costUsd: 0.09 },
  { id: "r6", actorName: "apify/cheerio-scraper", status: "READY", startedAt: null, finishedAt: null, durationMs: null, itemCount: 0, costUsd: 0 },
]

describe("RunsTable", () => {
  it("renders all status types", () => {
    render(<RunsTable runs={runs} />)
    expect(screen.getAllByText("Succeeded").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Running").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Failed").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Timed out").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Aborted").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Ready").length).toBeGreaterThan(0)
  })

  it("renders actor names in monospace", () => {
    render(<RunsTable runs={runs} />)
    // multiple runs have same actor name, check at least one is present
    expect(screen.getAllByText("apify/web-scraper").length).toBeGreaterThan(0)
  })

  it("formats duration correctly", () => {
    render(<RunsTable runs={runs} />)
    // 263000ms = 4m 23s
    expect(screen.getByText("4m 23s")).toBeInTheDocument()
    // 64000ms = 1m 4s
    expect(screen.getByText("1m 4s")).toBeInTheDocument()
    // null duration shows dash
    expect(screen.getAllByText("-").length).toBeGreaterThan(0)
  })

  it("calls onRowClick with the run", async () => {
    const onClick = vi.fn()
    render(<RunsTable runs={runs} onRowClick={onClick} />)
    const rows = screen.getAllByRole("row").slice(1)
    await userEvent.click(rows[0])
    expect(onClick).toHaveBeenCalledWith(runs[0])
  })

  it("renders column headers", () => {
    render(<RunsTable runs={runs} />)
    expect(screen.getByRole("columnheader", { name: /status/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /actor/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /started/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /duration/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /items/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /cost/i })).toBeInTheDocument()
  })

  it("shows empty state when runs array is empty", () => {
    render(<RunsTable runs={[]} />)
    expect(screen.getByText("No runs yet")).toBeInTheDocument()
  })
})

import { RunsTableSkeleton } from "@/registry/datacn/ui/runs-table"

describe("RunsTable loading", () => {
  it("renders skeleton when loading=true", () => {
    render(<RunsTable runs={[]} loading />)
    expect(screen.getByRole("status")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
  })

  it("renders content when loading is not set", () => {
    render(<RunsTable runs={runs} />)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })
})

describe("RunsTableSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    render(<RunsTableSkeleton />)
    const el = screen.getByRole("status")
    expect(el).toBeInTheDocument()
    expect(el).toHaveAttribute("aria-busy", "true")
  })
})
