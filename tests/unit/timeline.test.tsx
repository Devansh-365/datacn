import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { Timeline } from "@/registry/datacn/ui/timeline"
import type { TimelineEvent } from "@/registry/datacn/ui/timeline"

const events: TimelineEvent[] = [
  { id: "1", timestamp: "2026-01-01T10:00:00Z", title: "Run queued",    status: "info"    },
  { id: "2", timestamp: "2026-01-01T10:01:00Z", title: "Run started",   status: "running" },
  { id: "3", timestamp: "2026-01-01T10:02:00Z", title: "Warning found", status: "warning" },
  { id: "4", timestamp: "2026-01-01T10:03:00Z", title: "Error hit",     status: "error"   },
  { id: "5", timestamp: "2026-01-01T10:04:00Z", title: "Run done",      status: "success" },
]

describe("Timeline", () => {
  it("renders a list with correct semantics", () => {
    render(<Timeline events={events} />)
    expect(screen.getByRole("list")).toBeInTheDocument()
    expect(screen.getAllByRole("listitem")).toHaveLength(5)
  })

  it("renders all event titles", () => {
    render(<Timeline events={events} />)
    for (const e of events) {
      expect(screen.getByText(e.title)).toBeInTheDocument()
    }
  })

  it("renders time elements with dateTime attributes", () => {
    const { container } = render(<Timeline events={events} />)
    const times = container.querySelectorAll("time")
    expect(times.length).toBe(5)
    for (const t of times) {
      expect(t.getAttribute("dateTime")).toBeTruthy()
    }
  })

  it("includes sr-only status labels", () => {
    render(<Timeline events={events} />)
    expect(screen.getByText("Running")).toBeInTheDocument()
    expect(screen.getByText("Success")).toBeInTheDocument()
    expect(screen.getByText("Error")).toBeInTheDocument()
  })

  it("renders metadata as key=value chips", () => {
    const withMeta: TimelineEvent[] = [
      { id: "m1", timestamp: "2026-01-01T10:00:00Z", title: "Event", metadata: { count: 42, pool: "EU" } },
    ]
    render(<Timeline events={withMeta} />)
    expect(screen.getByText("count")).toBeInTheDocument()
    expect(screen.getByText("42")).toBeInTheDocument()
    expect(screen.getByText("pool")).toBeInTheDocument()
    expect(screen.getByText("EU")).toBeInTheDocument()
  })

  it("renders children slot inside event nodes", () => {
    const withChild: TimelineEvent[] = [
      { id: "c1", timestamp: "2026-01-01T10:00:00Z", title: "Event", children: <span>Custom content</span> },
    ]
    render(<Timeline events={withChild} />)
    expect(screen.getByText("Custom content")).toBeInTheDocument()
  })

  it("renders horizontal orientation", () => {
    const { container } = render(<Timeline events={events} orientation="horizontal" />)
    expect(container.querySelector("[data-orientation='horizontal']")).toBeInTheDocument()
  })

  it("applies maxHeight style", () => {
    const { container } = render(<Timeline events={events} maxHeight={300} />)
    const root = container.querySelector("[data-slot='timeline']") as HTMLElement
    expect(root.style.maxHeight).toBe("300px")
  })

  it("renders pending status", () => {
    const e: TimelineEvent[] = [
      { id: "p1", timestamp: "2026-01-01T10:00:00Z", title: "Waiting", status: "pending" },
    ]
    render(<Timeline events={e} />)
    expect(screen.getByText("Pending")).toBeInTheDocument()
  })

  it("renders 10 events correctly", () => {
    const many: TimelineEvent[] = Array.from({ length: 10 }, (_, i) => ({
      id: `e${i}`, timestamp: "2026-01-01T10:00:00Z", title: `Event ${i}`,
    }))
    render(<Timeline events={many} />)
    expect(screen.getAllByRole("listitem")).toHaveLength(10)
  })
})

import { TimelineSkeleton } from "@/registry/datacn/ui/timeline"

describe("Timeline loading", () => {
  it("renders skeleton when loading=true", () => {
    render(<Timeline events={[]} loading />)
    expect(screen.getByRole("status")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
  })

  it("renders content when loading is not set", () => {
    render(<Timeline events={[{ id: "1", title: "Start", status: "success", timestamp: new Date() }]} />)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })
})

describe("TimelineSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    render(<TimelineSkeleton />)
    const el = screen.getByRole("status")
    expect(el).toBeInTheDocument()
    expect(el).toHaveAttribute("aria-busy", "true")
  })
})
