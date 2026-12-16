import { describe, expect, it, vi } from "vitest"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import {
  ChangeFeed,
  ChangeFeedSkeleton,
  type ChangeEvent,
} from "@/registry/datacn/ui/change-feed"

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const events: ChangeEvent[] = [
  {
    id: "e1",
    type: "added",
    itemKey: "Stride Runner",
    timestamp: "2026-12-17T09:00:00Z",
    current: { name: "Stride Runner", price: 120, stock: "in stock" },
  },
  {
    id: "e2",
    type: "removed",
    itemKey: "Ridge RS-X",
    timestamp: "2026-12-17T08:00:00Z",
    previous: { name: "Ridge RS-X", price: 110, stock: "out of stock" },
  },
  {
    id: "e3",
    type: "changed",
    itemKey: "Peak Boost Trainer",
    timestamp: "2026-12-17T07:00:00Z",
    changes: [
      { field: "price", oldValue: 190, newValue: 165 },
      { field: "stock", oldValue: "out of stock", newValue: "in stock" },
    ],
    current: { name: "Peak Boost Trainer", price: 165, stock: "in stock" },
    previous: { name: "Peak Boost Trainer", price: 190, stock: "out of stock" },
  },
]

// ─── Render helpers ───────────────────────────────────────────────────────────

function renderFeed(props: Partial<React.ComponentProps<typeof ChangeFeed>> = {}) {
  return render(
    <ChangeFeed events={events} keyField="name" {...props} />,
  )
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("ChangeFeed", () => {
  // ── Renders all event types ──────────────────────────────────────────────

  it("renders all three event types by default", () => {
    renderFeed()
    expect(screen.getByText("Stride Runner")).toBeInTheDocument()
    expect(screen.getByText("Ridge RS-X")).toBeInTheDocument()
    expect(screen.getByText("Peak Boost Trainer")).toBeInTheDocument()
  })

  it("renders type filter toggles with correct labels", () => {
    renderFeed()
    expect(screen.getByRole("checkbox", { name: /Added/i })).toBeInTheDocument()
    expect(screen.getByRole("checkbox", { name: /Removed/i })).toBeInTheDocument()
    expect(screen.getByRole("checkbox", { name: /Changed/i })).toBeInTheDocument()
  })

  it("marks all type toggles as checked by default", () => {
    renderFeed()
    expect(screen.getByRole("checkbox", { name: /Added/i })).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("checkbox", { name: /Removed/i })).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("checkbox", { name: /Changed/i })).toHaveAttribute("aria-checked", "true")
  })

  // ── Filter by change type ────────────────────────────────────────────────

  it("hides events when their type filter is toggled off", async () => {
    renderFeed()
    // Turn off "Added"
    await userEvent.click(screen.getByRole("checkbox", { name: /Added/i }))
    expect(screen.queryByText("Stride Runner")).not.toBeInTheDocument()
    expect(screen.getByText("Ridge RS-X")).toBeInTheDocument()
    expect(screen.getByText("Peak Boost Trainer")).toBeInTheDocument()
  })

  it("shows only the selected type when others are toggled off", async () => {
    renderFeed()
    await userEvent.click(screen.getByRole("checkbox", { name: /Added/i }))
    await userEvent.click(screen.getByRole("checkbox", { name: /Changed/i }))
    expect(screen.getByText("Ridge RS-X")).toBeInTheDocument()
    expect(screen.queryByText("Stride Runner")).not.toBeInTheDocument()
    expect(screen.queryByText("Peak Boost Trainer")).not.toBeInTheDocument()
  })

  it("respects initial typeFilter prop", () => {
    renderFeed({ typeFilter: ["added"] })
    expect(screen.getByText("Stride Runner")).toBeInTheDocument()
    expect(screen.queryByText("Ridge RS-X")).not.toBeInTheDocument()
    expect(screen.queryByText("Peak Boost Trainer")).not.toBeInTheDocument()
  })

  // ── Field-level diff for changed items ───────────────────────────────────

  it("shows field-level diff rows for changed events", () => {
    renderFeed()
    // Both changed fields should appear
    expect(screen.getByText("price")).toBeInTheDocument()
    expect(screen.getByText("stock")).toBeInTheDocument()
  })

  it("shows old and new values for a changed field", () => {
    renderFeed()
    // Old price (struck through) and new price
    expect(screen.getByText("190")).toBeInTheDocument()
    expect(screen.getByText("165")).toBeInTheDocument()
  })

  it("shows ArrowDown icon for a price decrease", () => {
    renderFeed()
    // The numeric delta for 190 -> 165 is a decrease
    const decreaseLabel = screen.getByLabelText(/decreased by.*percent/i)
    expect(decreaseLabel).toBeInTheDocument()
  })

  it("applies per-field formatter when fields prop is set", () => {
    renderFeed({
      fields: {
        price: { label: "Price", format: (v) => `$${v}` },
      },
    })
    expect(screen.getByText("Price")).toBeInTheDocument()
    expect(screen.getByText("$190")).toBeInTheDocument()
    expect(screen.getByText("$165")).toBeInTheDocument()
  })

  it("hides fields not in the fields allowlist", () => {
    renderFeed({ fields: { price: { label: "Price" } } })
    // "stock" field should not appear in field diffs
    const feedList = screen.getByRole("list", { name: /Change feed/i })
    expect(within(feedList).queryByText("stock")).not.toBeInTheDocument()
  })

  // ── Search ───────────────────────────────────────────────────────────────

  it("renders search input when searchable=true (default)", () => {
    renderFeed()
    expect(screen.getByRole("searchbox", { name: /Search/i })).toBeInTheDocument()
  })

  it("hides search input when searchable=false", () => {
    renderFeed({ searchable: false })
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument()
  })

  it("filters events by item key when searching", async () => {
    renderFeed()
    await userEvent.type(screen.getByRole("searchbox"), "Stride")
    expect(screen.getByText("Stride Runner")).toBeInTheDocument()
    expect(screen.queryByText("Ridge RS-X")).not.toBeInTheDocument()
    expect(screen.queryByText("Peak Boost Trainer")).not.toBeInTheDocument()
  })

  it("filters events by field value when searching", async () => {
    renderFeed()
    // "out of stock" is the old stock value on the changed Peak Boost event
    await userEvent.type(screen.getByRole("searchbox"), "out of stock")
    expect(screen.getByText("Peak Boost Trainer")).toBeInTheDocument()
    expect(screen.queryByText("Stride Runner")).not.toBeInTheDocument()
  })

  // ── Empty state ──────────────────────────────────────────────────────────

  it("shows no-changes message when events array is empty", () => {
    render(<ChangeFeed events={[]} keyField="name" />)
    expect(
      screen.getByText("No changes detected between runs."),
    ).toBeInTheDocument()
  })

  it("shows filter message when events exist but none match", async () => {
    renderFeed()
    await userEvent.type(screen.getByRole("searchbox"), "zzznomatch")
    expect(
      screen.getByText("No events match the current filter."),
    ).toBeInTheDocument()
  })

  // ── Loading skeleton ─────────────────────────────────────────────────────

  it("renders skeleton when loading=true", () => {
    renderFeed({ loading: true })
    expect(screen.getByRole("generic", { name: /Loading change feed/i })).toBeInTheDocument()
    expect(screen.queryByText("Stride Runner")).not.toBeInTheDocument()
  })

  it("renders ChangeFeedSkeleton standalone", () => {
    render(<ChangeFeedSkeleton />)
    expect(document.querySelector("[data-slot='change-feed-skeleton']")).toBeInTheDocument()
  })

  // ── onEventClick callback ────────────────────────────────────────────────

  it("calls onEventClick when a row is clicked", async () => {
    const handler = vi.fn()
    renderFeed({ onEventClick: handler })
    await userEvent.click(screen.getByText("Stride Runner"))
    expect(handler).toHaveBeenCalledOnce()
    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({ id: "e1", type: "added" }),
    )
  })

  it("calls onEventClick on keyboard Enter", async () => {
    const handler = vi.fn()
    renderFeed({ onEventClick: handler })
    const row = screen.getByRole("listitem", { name: /Added: Stride Runner/i })
    row.focus()
    await userEvent.keyboard("{Enter}")
    expect(handler).toHaveBeenCalledOnce()
  })

  it("does not add tabIndex when onEventClick is not set", () => {
    renderFeed()
    const row = screen.getByRole("listitem", { name: /Added: Stride Runner/i })
    expect(row).not.toHaveAttribute("tabindex")
  })

  // ── Virtualization ───────────────────────────────────────────────────────

  it("renders all rows when count is below virtualizeThreshold", () => {
    renderFeed({ virtualizeThreshold: 10 })
    // 3 events < threshold 10, so all are rendered
    expect(screen.getByText("Stride Runner")).toBeInTheDocument()
    expect(screen.getByText("Ridge RS-X")).toBeInTheDocument()
    expect(screen.getByText("Peak Boost Trainer")).toBeInTheDocument()
  })

  it("virtualizes when event count exceeds virtualizeThreshold", () => {
    const manyEvents: ChangeEvent[] = Array.from({ length: 5 }, (_, i) => ({
      id: `v${i}`,
      type: "added" as const,
      itemKey: `Item ${i}`,
      timestamp: "2026-12-17T00:00:00Z",
      current: { name: `Item ${i}` },
    }))
    render(
      <ChangeFeed
        events={manyEvents}
        keyField="name"
        virtualizeThreshold={3}
      />,
    )
    // The virtualizer container should be present
    const list = screen.getByRole("list", { name: /Change feed/i })
    // The virtualizer renders a positioned container div inside the list
    const inner = list.querySelector("[style*='position: relative']")
    expect(inner).toBeInTheDocument()
  })

  // ── Accessibility ────────────────────────────────────────────────────────

  it("does not rely on color alone for change type (icons present)", () => {
    renderFeed()
    // Each changed row has an aria-label that includes the type name
    expect(screen.getByRole("listitem", { name: /Added: Stride Runner/i })).toBeInTheDocument()
    expect(screen.getByRole("listitem", { name: /Removed: Ridge RS-X/i })).toBeInTheDocument()
    expect(screen.getByRole("listitem", { name: /Changed: Peak Boost Trainer/i })).toBeInTheDocument()
  })

  it("has an aria-live region for the event count", () => {
    renderFeed()
    const live = document.querySelector("[aria-live='polite']")
    expect(live).toBeInTheDocument()
    expect(live?.textContent).toMatch(/events?/)
  })
})
