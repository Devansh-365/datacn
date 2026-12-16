import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { RunStatusBadge, RunStatusBadgeSkeleton, runStatusMeta } from "@/registry/datacn/ui/run-status-badge"
import type { RunStatus } from "@/registry/datacn/ui/run-status-badge"

const ALL_STATUSES: RunStatus[] = [
  "READY",
  "RUNNING",
  "SUCCEEDED",
  "FAILED",
  "TIMED_OUT",
  "TIMING_OUT",
  "ABORTED",
  "ABORTING",
]

describe("RunStatusBadge", () => {
  it("renders a label for every status", () => {
    for (const status of ALL_STATUSES) {
      const { unmount } = render(<RunStatusBadge status={status} />)
      expect(screen.getAllByText(runStatusMeta[status].label).length).toBeGreaterThan(0)
      unmount()
    }
  })

  it("includes sr-only status text so color is not the only signal", () => {
    render(<RunStatusBadge status="RUNNING" />)
    expect(screen.getByText(/status: Running/i)).toBeInTheDocument()
  })

  it("applies data-status attribute for targeting", () => {
    const { container } = render(<RunStatusBadge status="SUCCEEDED" />)
    expect(container.querySelector("[data-status='SUCCEEDED']")).not.toBeNull()
  })

  it("renders RUNNING with an animated icon", () => {
    const { container } = render(<RunStatusBadge status="RUNNING" />)
    const icon = container.querySelector("svg")
    expect(icon?.classList.contains("animate-spin")).toBe(true)
  })

  it("renders SUCCEEDED with success tone classes", () => {
    const { container } = render(<RunStatusBadge status="SUCCEEDED" />)
    const badge = container.querySelector("[data-slot='run-status-badge']")
    expect(badge?.className).toMatch(/text-success/)
  })

  it("renders FAILED with error tone classes", () => {
    const { container } = render(<RunStatusBadge status="FAILED" />)
    const badge = container.querySelector("[data-slot='run-status-badge']")
    expect(badge?.className).toMatch(/text-error/)
  })

  it("applies sm size classes", () => {
    const { container } = render(<RunStatusBadge status="READY" size="sm" />)
    const badge = container.querySelector("[data-slot='run-status-badge']")
    expect(badge?.className).toMatch(/h-5/)
  })

  it("applies md size by default", () => {
    const { container } = render(<RunStatusBadge status="READY" />)
    const badge = container.querySelector("[data-slot='run-status-badge']")
    expect(badge?.className).toMatch(/h-6/)
  })

  it("passes className through", () => {
    const { container } = render(<RunStatusBadge status="ABORTED" className="my-custom" />)
    expect(container.querySelector(".my-custom")).not.toBeNull()
  })
})

describe("runStatusMeta", () => {
  it("exports a meta entry for every RunStatus", () => {
    for (const status of ALL_STATUSES) {
      expect(runStatusMeta[status]).toBeDefined()
      expect(runStatusMeta[status].label).toBeTruthy()
      expect(runStatusMeta[status].tone).toBeTruthy()
      expect(runStatusMeta[status].icon).toBeDefined()
    }
  })

  it("RUNNING has pulse: true", () => {
    expect(runStatusMeta["RUNNING"].pulse).toBe(true)
  })

  it("TIMING_OUT has pulse: true", () => {
    expect(runStatusMeta["TIMING_OUT"].pulse).toBe(true)
  })

  it("ABORTING has pulse: true", () => {
    expect(runStatusMeta["ABORTING"].pulse).toBe(true)
  })

  it("SUCCEEDED has tone: success", () => {
    expect(runStatusMeta["SUCCEEDED"].tone).toBe("success")
  })

  it("FAILED has tone: error", () => {
    expect(runStatusMeta["FAILED"].tone).toBe("error")
  })
})

describe("RunStatusBadge loading", () => {
  it("renders skeleton when loading=true", () => {
    const { container } = render(<RunStatusBadge status="RUNNING" loading />)
    expect(container.querySelector("[data-slot='run-status-badge-skeleton']")).not.toBeNull()
    expect(container.querySelector("[role='status']")).not.toBeNull()
    expect(container.querySelector("[data-slot='run-status-badge']")).toBeNull()
  })

  it("renders content when loading is not set", () => {
    render(<RunStatusBadge status="RUNNING" />)
    expect(screen.getAllByText("Running").length).toBeGreaterThan(0)
  })
})

describe("RunStatusBadgeSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    const { container } = render(<RunStatusBadgeSkeleton />)
    const el = container.querySelector("[role='status']")
    expect(el).not.toBeNull()
    expect(el?.getAttribute("aria-busy")).toBe("true")
  })

  it("renders sm height when size=sm", () => {
    const { container } = render(<RunStatusBadgeSkeleton size="sm" />)
    const skeleton = container.querySelector(".h-5")
    expect(skeleton).not.toBeNull()
  })
})
