import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { CrawlProgress } from "@/registry/datacn/ui/crawl-progress"
import type { CrawlStats } from "@/registry/datacn/ui/crawl-progress"

const base: CrawlStats = {
  handled: 450,
  total: 1200,
  queued: 320,
  failed: 5,
  startedAt: new Date(Date.now() - 60000),
  ratePerMinute: 112,
}

describe("CrawlProgress", () => {
  it("renders a progressbar with correct aria attributes", () => {
    render(<CrawlProgress stats={base} />)
    const bar = screen.getByRole("progressbar")
    expect(bar).toBeInTheDocument()
    expect(bar.getAttribute("aria-valuenow")).toBe("450")
    expect(bar.getAttribute("aria-valuemax")).toBe("1200")
  })

  it("shows handled and total counts", () => {
    render(<CrawlProgress stats={base} />)
    expect(screen.getAllByText(/450/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/1,200/).length).toBeGreaterThan(0)
  })

  it("shows queued count", () => {
    render(<CrawlProgress stats={base} />)
    expect(screen.getByText("Queued")).toBeInTheDocument()
    expect(screen.getByText("320")).toBeInTheDocument()
  })

  it("shows failed count", () => {
    render(<CrawlProgress stats={base} />)
    expect(screen.getByText("Failed")).toBeInTheDocument()
  })

  it("shows rate", () => {
    render(<CrawlProgress stats={base} />)
    expect(screen.getByText("112.0/min")).toBeInTheDocument()
  })

  it("shows ETA when total and rate are known", () => {
    render(<CrawlProgress stats={base} />)
    expect(screen.getByText("ETA")).toBeInTheDocument()
  })

  it("omits ETA when total is unknown", () => {
    const noTotal: CrawlStats = { ...base, total: undefined }
    render(<CrawlProgress stats={noTotal} />)
    expect(screen.queryByText("ETA")).not.toBeInTheDocument()
  })

  it("renders indeterminate bar when total is unknown", () => {
    const noTotal: CrawlStats = { ...base, total: undefined }
    const { container } = render(<CrawlProgress stats={noTotal} />)
    // The progressbar should not have aria-valuemax when total is unknown
    const bar = screen.getByRole("progressbar")
    expect(bar.hasAttribute("aria-valuemax")).toBe(false)
  })

  it("renders sparkline SVG when history has 2+ points", () => {
    const { container } = render(<CrawlProgress stats={base} history={[80, 90, 100, 112]} />)
    expect(container.querySelector("svg")).not.toBeNull()
  })

  it("omits sparkline when history is empty", () => {
    const { container } = render(<CrawlProgress stats={base} history={[]} />)
    expect(container.querySelector("svg")).toBeNull()
  })

  it("shows retries stat when provided", () => {
    render(<CrawlProgress stats={{ ...base, retries: 18 }} />)
    expect(screen.getByText("Retries")).toBeInTheDocument()
  })

  it("marks done when handled equals total", () => {
    render(<CrawlProgress stats={{ ...base, handled: 1200, queued: 0 }} />)
    expect(screen.getByText("Complete")).toBeInTheDocument()
  })
})

import { CrawlProgressSkeleton } from "@/registry/datacn/ui/crawl-progress"

describe("CrawlProgress loading", () => {
  it("renders skeleton when loading=true", () => {
    render(<CrawlProgress stats={base} loading />)
    expect(screen.getByRole("status")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
  })

  it("renders content when loading is not set", () => {
    render(<CrawlProgress stats={base} />)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })
})

describe("CrawlProgressSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    render(<CrawlProgressSkeleton />)
    const el = screen.getByRole("status")
    expect(el).toBeInTheDocument()
    expect(el).toHaveAttribute("aria-busy", "true")
  })
})
