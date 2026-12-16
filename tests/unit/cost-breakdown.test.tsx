import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { CostBreakdown, CostBreakdownSkeleton } from "@/registry/datacn/ui/cost-breakdown"
import type { CostItem } from "@/registry/datacn/ui/cost-breakdown"

const items: CostItem[] = [
  { label: "Compute units", quantity: 128.4, unit: "CU", unitCost: 0.004, subtotal: 0.5136 },
  { label: "Dataset writes", quantity: 48200, unit: "rows", unitCost: 0.000002, subtotal: 0.0964 },
  { label: "Residential proxy", quantity: 1.84, unit: "GB", unitCost: 8.0, subtotal: 14.72 },
]

describe("CostBreakdown", () => {
  it("renders all line items", () => {
    render(<CostBreakdown items={items} />)
    expect(screen.getByText("Compute units")).toBeInTheDocument()
    expect(screen.getByText("Dataset writes")).toBeInTheDocument()
    expect(screen.getByText("Residential proxy")).toBeInTheDocument()
  })

  it("renders a footer total row", () => {
    render(<CostBreakdown items={items} />)
    expect(screen.getByText("Total")).toBeInTheDocument()
    // total = 0.5136 + 0.0964 + 14.72 = 15.33
    expect(screen.getByText("$15.33")).toBeInTheDocument()
  })

  it("formats subtotal currency correctly (USD default)", () => {
    render(<CostBreakdown items={items} />)
    // subtotal for proxy is $14.72
    expect(screen.getByText("$14.72")).toBeInTheDocument()
  })

  it("supports custom currency", () => {
    render(<CostBreakdown items={[{ label: "Servers", quantity: 1, unit: "unit", unitCost: 100, subtotal: 100 }]} currency="EUR" />)
    // unit cost and subtotal both show €100.00, plus total €100.00 — just check at least one exists
    expect(screen.getAllByText("€100.00").length).toBeGreaterThan(0)
  })

  it("shows percent bars by default", () => {
    render(<CostBreakdown items={items} />)
    const bars = document.querySelectorAll("[role='presentation']")
    expect(bars.length).toBe(items.length)
  })

  it("does not show percent bars when showPercentBars=false", () => {
    render(<CostBreakdown items={items} showPercentBars={false} />)
    expect(document.querySelectorAll("[role='presentation']").length).toBe(0)
  })

  it("renders correct column headers", () => {
    render(<CostBreakdown items={items} />)
    expect(screen.getByRole("columnheader", { name: "Item" })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: "Qty" })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: "Unit" })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: "Unit cost" })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: "Subtotal" })).toBeInTheDocument()
  })

  it("handles empty items array without crash", () => {
    render(<CostBreakdown items={[]} />)
    expect(screen.getByText("Total")).toBeInTheDocument()
  })

  it("renders skeleton when loading=true", () => {
    const { container } = render(<CostBreakdown items={items} loading />)
    expect(container.querySelector("[data-slot='cost-breakdown-skeleton']")).not.toBeNull()
    expect(container.querySelector("[role='status']")).not.toBeNull()
    expect(screen.queryByText("Total")).toBeNull()
  })

  it("renders content when loading is not set", () => {
    render(<CostBreakdown items={items} />)
    expect(screen.getByText("Total")).toBeInTheDocument()
  })
})

describe("CostBreakdownSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    const { container } = render(<CostBreakdownSkeleton />)
    const el = container.querySelector("[role='status']")
    expect(el).not.toBeNull()
    expect(el?.getAttribute("aria-busy")).toBe("true")
  })
})
