import { describe, expect, it } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { LogViewer } from "@/registry/datacn/ui/log-viewer"
import type { LogLine } from "@/registry/datacn/ui/log-viewer"

const lines: LogLine[] = [
  { timestamp: "2026-01-01T10:00:00Z", level: "debug", message: "Starting up" },
  { timestamp: "2026-01-01T10:00:01Z", level: "info",  message: "Connected to proxy" },
  { timestamp: "2026-01-01T10:00:02Z", level: "warn",  message: "Retry on /path" },
  { timestamp: "2026-01-01T10:00:03Z", level: "error", message: "HTTP 403 blocked" },
  { timestamp: "2026-01-01T10:00:04Z", level: "info",  message: "Done crawling" },
]

describe("LogViewer", () => {
  it("renders all lines", () => {
    render(<LogViewer lines={lines} />)
    expect(screen.getByText("Starting up")).toBeInTheDocument()
    expect(screen.getByText("Done crawling")).toBeInTheDocument()
  })

  it("shows level badges for each line", () => {
    render(<LogViewer lines={lines} />)
    expect(screen.getAllByText("DBG")).toHaveLength(1)
    expect(screen.getAllByText("INF")).toHaveLength(2)
    expect(screen.getAllByText("WRN")).toHaveLength(1)
    expect(screen.getAllByText("ERR")).toHaveLength(1)
  })

  it("shows level filter toggle buttons with counts", () => {
    render(<LogViewer lines={lines} />)
    // debug button with count 1
    expect(screen.getByRole("checkbox", { name: /Show debug logs \(1\)/i })).toBeInTheDocument()
    // error button with count 1
    expect(screen.getByRole("checkbox", { name: /Show error logs \(1\)/i })).toBeInTheDocument()
  })

  it("hides lines when a level is toggled off", () => {
    render(<LogViewer lines={lines} />)
    const debugBtn = screen.getByRole("checkbox", { name: /Show debug logs/i })
    fireEvent.click(debugBtn)
    expect(screen.queryByText("Starting up")).not.toBeInTheDocument()
    expect(screen.getByText("Done crawling")).toBeInTheDocument()
  })

  it("filters lines by search query", () => {
    render(<LogViewer lines={lines} />)
    const search = screen.getByLabelText("Search log lines")
    fireEvent.change(search, { target: { value: "403" } })
    // "1 / 5" summary confirms one line visible
    expect(screen.getByText("1 / 5")).toBeInTheDocument()
    expect(screen.queryByText("Starting up")).not.toBeInTheDocument()
  })

  it("accepts raw string lines and parses level prefix", () => {
    const raw = ["[info] Server started", "[error] Connection failed", "No prefix line"]
    render(<LogViewer lines={raw} />)
    expect(screen.getByText("[info] Server started")).toBeInTheDocument()
    expect(screen.getByText("[error] Connection failed")).toBeInTheDocument()
  })

  it("shows line count summary", () => {
    render(<LogViewer lines={lines} />)
    expect(screen.getByText("5 / 5")).toBeInTheDocument()
  })

  it("copy button is present", () => {
    render(<LogViewer lines={lines} />)
    expect(screen.getByLabelText("Copy visible lines")).toBeInTheDocument()
  })

  it("wrap toggle button is present", () => {
    render(<LogViewer lines={lines} />)
    expect(screen.getByLabelText(/line wrap/i)).toBeInTheDocument()
  })

  it("tail follow button is present", () => {
    render(<LogViewer lines={lines} />)
    expect(screen.getByLabelText(/follow tail|unfollow tail/i)).toBeInTheDocument()
  })

  it("shows empty state message when all filtered", () => {
    render(<LogViewer lines={lines} />)
    const search = screen.getByLabelText("Search log lines")
    fireEvent.change(search, { target: { value: "xyznonexistentstring" } })
    expect(screen.getByText(/No log lines match/i)).toBeInTheDocument()
  })

  it("virtualizes when line count exceeds threshold", () => {
    const many: LogLine[] = Array.from({ length: 600 }, (_, i) => ({
      level: "info" as const,
      message: `Line ${i}`,
    }))
    render(<LogViewer lines={many} virtualizeThreshold={500} />)
    // Virtualized: not all 600 DOM nodes present
    const rendered = screen.queryAllByText(/^Line \d+$/)
    expect(rendered.length).toBeLessThan(600)
  })
})

import { LogViewerSkeleton } from "@/registry/datacn/ui/log-viewer"

describe("LogViewer loading", () => {
  it("renders skeleton when loading=true", () => {
    render(<LogViewer lines={[]} loading />)
    expect(screen.getByRole("status")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
  })

  it("renders content when loading is not set", () => {
    render(<LogViewer lines={[{ level: "info", message: "hello", timestamp: "2024-01-01T00:00:00Z" }]} />)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })
})

describe("LogViewerSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    render(<LogViewerSkeleton />)
    const el = screen.getByRole("status")
    expect(el).toBeInTheDocument()
    expect(el).toHaveAttribute("aria-busy", "true")
  })
})
