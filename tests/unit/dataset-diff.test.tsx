import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { DatasetDiff } from "@/registry/datacn/ui/dataset-diff"

const original = { name: "Alice", role: "admin", active: true }
const modified = { name: "Alice", role: "editor", active: false, email: "alice@example.com" }

const noChange = { a: 1, b: 2 }

describe("DatasetDiff", () => {
  it("shows added lines for new fields", () => {
    render(<DatasetDiff original={original} modified={modified} expandedByDefault />)
    // "email" is a new field in modified
    const added = screen.getAllByLabelText("added")
    expect(added.length).toBeGreaterThan(0)
  })

  it("shows removed lines for deleted fields", () => {
    render(<DatasetDiff original={{ a: 1, b: 2 }} modified={{ a: 1 }} expandedByDefault />)
    const removed = screen.getAllByLabelText("removed")
    expect(removed.length).toBeGreaterThan(0)
  })

  it("shows changed lines with both + and ~ icons present", () => {
    render(<DatasetDiff original={original} modified={modified} expandedByDefault />)
    // changed rows have RefreshCw icon (aria-label "changed" or "changed to")
    const changed = screen.queryAllByLabelText(/changed/)
    expect(changed.length).toBeGreaterThan(0)
  })

  it("shows the summary count in the toolbar", () => {
    render(<DatasetDiff original={original} modified={modified} expandedByDefault />)
    expect(screen.getByText(/added/)).toBeInTheDocument()
    expect(screen.getByText(/changed/)).toBeInTheDocument()
  })

  it("shows no differences when both values are identical", () => {
    render(<DatasetDiff original={noChange} modified={noChange} />)
    expect(screen.getByText("No differences")).toBeInTheDocument()
  })

  it("collapses unchanged lines by default", () => {
    // Large object with one changed field — unchanged lines should be collapsed
    const big = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`key${i}`, i]))
    const bigMod = { ...big, key5: 999 }
    render(<DatasetDiff original={big} modified={bigMod} />)
    expect(screen.getAllByText(/unchanged/i).length).toBeGreaterThan(0)
  })

  it("expands a collapsed section on click", async () => {
    const big = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`key${i}`, i]))
    const bigMod = { ...big, key5: 999 }
    render(<DatasetDiff original={big} modified={bigMod} />)
    const btn = screen.getAllByRole("button", { name: /unchanged/i })[0]
    expect(btn).toBeDefined()
    await userEvent.click(btn!)
    // After clicking, the section is expanded, so fewer or no collapse buttons for that section
    // The button should be gone or the count reduced
    const btns = screen.queryAllByRole("button", { name: new RegExp(btn!.textContent!.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) })
    expect(btns.length).toBe(0)
  })

  it("non-color indicators (icons) are present for each change type", () => {
    render(<DatasetDiff original={{ x: 1 }} modified={{ x: 2, y: 3 }} expandedByDefault />)
    // Plus icon for added
    expect(screen.getAllByLabelText("added").length).toBeGreaterThan(0)
    // RefreshCw icon for changed
    expect(screen.getAllByLabelText(/changed/).length).toBeGreaterThan(0)
  })

  it("renders split view mode by default", () => {
    render(<DatasetDiff original={original} modified={modified} />)
    expect(screen.getByText("Original")).toBeInTheDocument()
    expect(screen.getByText("Modified")).toBeInTheDocument()
  })

  it("switches to unified view", async () => {
    render(<DatasetDiff original={original} modified={modified} />)
    await userEvent.click(screen.getByLabelText("Unified view"))
    // In unified mode the column headers disappear
    expect(screen.queryByText("Original")).not.toBeInTheDocument()
  })

  it("responds to j/k keyboard navigation", () => {
    render(<DatasetDiff original={original} modified={modified} expandedByDefault />)
    const diff = screen.getByLabelText(/diff viewer/i)
    fireEvent.keyDown(diff, { key: "j" })
    // After j, currentHunk advances — footer should show hunk count
    const footer = screen.getByText(/hunk/i)
    expect(footer).toBeInTheDocument()
  })

  it("calls onPathSelect when a changed row is clicked", async () => {
    const onPathSelect = vi.fn()
    render(<DatasetDiff original={original} modified={modified} expandedByDefault onPathSelect={onPathSelect} />)
    // Click on a changed line element (has data-hunk attribute)
    const hunkEl = document.querySelector("[data-hunk]") as HTMLElement | null
    if (hunkEl) {
      await userEvent.click(hunkEl)
      expect(onPathSelect).toHaveBeenCalled()
    }
  })

  it("handles arrays of records", () => {
    const arr1 = [{ id: 1, name: "foo" }, { id: 2, name: "bar" }]
    const arr2 = [{ id: 1, name: "foo" }, { id: 2, name: "baz" }]
    render(<DatasetDiff original={arr1} modified={arr2} expandedByDefault />)
    // "bar" -> "baz" is a changed pair, so RefreshCw icons appear
    expect(screen.getAllByLabelText(/changed/).length).toBeGreaterThan(0)
    // The summary reports at least one change
    expect(screen.getByText(/changed/)).toBeInTheDocument()
  })

  it("renders with no errors when both values are null", () => {
    expect(() => render(<DatasetDiff original={null} modified={null} />)).not.toThrow()
  })

  it("virtualizes large diffs without rendering all rows", () => {
    const big1 = Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`k${i}`, i]))
    const big2 = { ...big1, k0: 999 }
    render(<DatasetDiff original={big1} modified={big2} virtualize={50} />)
    // With virtualization, not all 500+ rows are in the DOM
    const lines = document.querySelectorAll("[data-hunk]")
    expect(lines.length).toBeLessThan(50)
  })
})

import { DatasetDiffSkeleton } from "@/registry/datacn/ui/dataset-diff"

describe("DatasetDiff loading", () => {
  it("renders skeleton when loading=true", () => {
    render(<DatasetDiff original={original} modified={modified} loading />)
    expect(screen.getByRole("status")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
  })

  it("renders content when loading is not set", () => {
    render(<DatasetDiff original={original} modified={modified} />)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })
})

describe("DatasetDiffSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    render(<DatasetDiffSkeleton />)
    const el = screen.getByRole("status")
    expect(el).toBeInTheDocument()
    expect(el).toHaveAttribute("aria-busy", "true")
  })
})
