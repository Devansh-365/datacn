import { describe, it, expect } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { RunDetail } from "@/registry/datacn/blocks/run-detail"
import { DatasetExplorer } from "@/registry/datacn/blocks/dataset-explorer"
import { UsageOverview } from "@/registry/datacn/blocks/usage-overview"
import type { TimelineEvent } from "@/registry/datacn/ui/timeline"
import type { LogLine } from "@/registry/datacn/ui/log-viewer"
import type { Run } from "@/registry/datacn/ui/runs-table"
import type { CostItem } from "@/registry/datacn/ui/cost-breakdown"

// ---- Fixtures ---------------------------------------------------------------

const events: TimelineEvent[] = [
  { id: "e1", timestamp: "2026-12-12T08:00:00.000Z", title: "Run queued", status: "info" },
  { id: "e2", timestamp: "2026-12-12T08:00:04.000Z", title: "Run started", status: "info" },
  { id: "e3", timestamp: "2026-12-12T08:14:41.000Z", title: "Run finished", status: "success", description: "1,284 items collected." },
]

const logs: LogLine[] = [
  { timestamp: "2026-12-12T08:00:04.000Z", level: "info", message: "Actor started. Build 1.4.22." },
  { timestamp: "2026-12-12T08:00:06.000Z", level: "debug", message: "Proxy pool initialized." },
  { timestamp: "2026-12-12T08:04:30.000Z", level: "warn", message: "Retry rate is 18%, exceeds threshold 10%." },
  { timestamp: "2026-12-12T08:14:41.000Z", level: "info", message: "Actor finished. 1272 items. 12 failed." },
]

const output = {
  id: "a8f3k2Lq9WmZ",
  status: "SUCCEEDED",
  usageTotalUsd: 0.4874,
  stats: { itemsScraped: 1272, requestsFailed: 12 },
}

const datasetRows: Record<string, unknown>[] = [
  { url: "https://shop.example.com/p/1000", title: "Arc desk lamp", price: 163.55, inStock: true },
  { url: "https://shop.example.com/p/1001", title: "Oak standing desk", price: 284.74, inStock: false },
  { url: "https://shop.example.com/p/1002", title: "Mesh office chair", price: 219.99, inStock: true },
  { url: "https://shop.example.com/p/1003", title: "Cable management tray", price: 34.95, inStock: true },
  { url: "https://shop.example.com/p/1004", title: "Monitor arm", price: 89.00, inStock: false },
]

const costItems: CostItem[] = [
  { label: "Compute units", quantity: 128.4, unit: "CU", unitCost: 0.004, subtotal: 0.5136 },
  { label: "Residential proxy", quantity: 1.84, unit: "GB", unitCost: 8.0, subtotal: 14.72 },
  { label: "Dataset writes", quantity: 48200, unit: "rows", unitCost: 0.000002, subtotal: 0.0964 },
]

const recentRuns: Run[] = [
  { id: "run_01", actorName: "apify/web-scraper", status: "SUCCEEDED", startedAt: "2026-12-12T07:00:00.000Z", finishedAt: "2026-12-12T07:04:23.000Z", durationMs: 263000, itemCount: 1842, costUsd: 0.42 },
  { id: "run_02", actorName: "apify/cheerio-scraper", status: "RUNNING", startedAt: "2026-12-12T07:12:00.000Z", finishedAt: null, durationMs: null, itemCount: 503, costUsd: 0.11 },
  { id: "run_03", actorName: "apify/playwright-scraper", status: "FAILED", startedAt: "2026-12-12T06:30:00.000Z", finishedAt: "2026-12-12T06:31:04.000Z", durationMs: 64000, itemCount: 0, costUsd: 0.02 },
]

// ---- RunDetail --------------------------------------------------------------

describe("RunDetail block", () => {
  it("renders the run id in the header", () => {
    render(
      <RunDetail
        runId="a8f3k2Lq9WmZ"
        actorName="getascraper~product-scraper"
        status="SUCCEEDED"
        durationMs={877758}
        costUsd={0.4874}
        events={events}
        logs={logs}
        output={output}
      />
    )
    expect(screen.getByText("a8f3k2Lq9WmZ")).toBeInTheDocument()
  })

  it("renders the status badge", () => {
    render(
      <RunDetail
        runId="x1"
        status="RUNNING"
        durationMs={null}
        costUsd={null}
        events={events}
        logs={logs}
        output={output}
      />
    )
    expect(screen.getByText("Running")).toBeInTheDocument()
  })

  it("formats duration correctly", () => {
    render(
      <RunDetail
        runId="x2"
        status="SUCCEEDED"
        durationMs={877758}
        costUsd={0.4874}
        events={events}
        logs={logs}
        output={output}
      />
    )
    // 877758ms = 14m 38s (Math.round(37758 / 1000) = 38)
    expect(screen.getByText("14m 38s")).toBeInTheDocument()
  })

  it("renders the Timeline section", () => {
    render(
      <RunDetail
        runId="x3"
        status="SUCCEEDED"
        durationMs={null}
        costUsd={null}
        events={events}
        logs={logs}
        output={output}
      />
    )
    expect(screen.getByRole("region", { name: /run timeline/i })).toBeInTheDocument()
    expect(screen.getByText("Run queued")).toBeInTheDocument()
  })

  it("renders Logs and Output tabs", () => {
    render(
      <RunDetail
        runId="x4"
        status="FAILED"
        durationMs={64000}
        costUsd={0.02}
        events={events}
        logs={logs}
        output={output}
      />
    )
    expect(screen.getByRole("region", { name: /run output/i })).toBeInTheDocument()
  })

  it("omits duration and cost when null", () => {
    render(
      <RunDetail
        runId="x5"
        status="READY"
        durationMs={null}
        costUsd={null}
        events={[]}
        logs={[]}
        output={null}
      />
    )
    // Should not throw or render "undefined"
    expect(screen.queryByText("undefined")).not.toBeInTheDocument()
  })
})

// ---- DatasetExplorer -------------------------------------------------------

describe("DatasetExplorer block", () => {
  it("renders all data rows", () => {
    render(<DatasetExplorer data={datasetRows} />)
    expect(screen.getByText("Arc desk lamp")).toBeInTheDocument()
    expect(screen.getByText("Oak standing desk")).toBeInTheDocument()
  })

  it("shows the row inspector panel after clicking a row", () => {
    render(<DatasetExplorer data={datasetRows} />)
    // The side panel should not be visible initially
    expect(screen.queryByRole("complementary", { name: /row inspector/i })).not.toBeInTheDocument()
    // Click the first data row
    fireEvent.click(screen.getByText("Arc desk lamp"))
    // Panel should appear
    expect(screen.getByRole("complementary", { name: /row inspector/i })).toBeInTheDocument()
  })

  it("closes the row inspector when clicking the same row again", () => {
    render(<DatasetExplorer data={datasetRows} />)
    const row = screen.getByText("Arc desk lamp")
    fireEvent.click(row)
    expect(screen.getByRole("complementary", { name: /row inspector/i })).toBeInTheDocument()
    fireEvent.click(row)
    expect(screen.queryByRole("complementary", { name: /row inspector/i })).not.toBeInTheDocument()
  })

  it("renders the export button", () => {
    render(<DatasetExplorer data={datasetRows} exportFilename="test" />)
    expect(screen.getByRole("button", { name: /export/i })).toBeInTheDocument()
  })

  it("renders with empty data without throwing", () => {
    render(<DatasetExplorer data={[]} />)
    expect(screen.queryByText("Arc desk lamp")).not.toBeInTheDocument()
  })
})

// ---- UsageOverview ---------------------------------------------------------

describe("UsageOverview block", () => {
  it("renders both credit meters", () => {
    render(
      <UsageOverview
        computeUsed={128.4}
        computeTotal={500}
        proxyUsed={1.84}
        proxyTotal={10}
        costItems={costItems}
        runs={recentRuns}
      />
    )
    expect(screen.getByRole("meter", { name: /compute/i })).toBeInTheDocument()
    expect(screen.getByRole("meter", { name: /proxy/i })).toBeInTheDocument()
  })

  it("renders cost breakdown rows", () => {
    render(
      <UsageOverview
        computeUsed={128.4}
        computeTotal={500}
        proxyUsed={1.84}
        proxyTotal={10}
        costItems={costItems}
        runs={recentRuns}
      />
    )
    expect(screen.getByText("Compute units")).toBeInTheDocument()
    expect(screen.getByText("Residential proxy")).toBeInTheDocument()
  })

  it("renders recent runs table", () => {
    render(
      <UsageOverview
        computeUsed={128.4}
        computeTotal={500}
        proxyUsed={1.84}
        proxyTotal={10}
        costItems={costItems}
        runs={recentRuns}
      />
    )
    expect(screen.getByText("apify/web-scraper")).toBeInTheDocument()
    expect(screen.getByText("apify/playwright-scraper")).toBeInTheDocument()
  })

  it("shows resetsOn text when provided", () => {
    render(
      <UsageOverview
        computeUsed={50}
        computeTotal={500}
        proxyUsed={0.5}
        proxyTotal={10}
        costItems={costItems}
        runs={recentRuns}
        computeResetsOn="Jan 1"
        proxyResetsOn="Jan 1"
      />
    )
    // Both meters should show resets text
    expect(screen.getAllByText(/resets jan 1/i).length).toBeGreaterThanOrEqual(1)
  })
})
