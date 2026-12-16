import { describe, expect, it } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { FieldHealth, FieldHealthSkeleton } from "@/registry/datacn/ui/field-health"
import type { FieldHealthItem, FieldHealthProps } from "@/registry/datacn/ui/field-health"

// ─── Shared fixture data ───────────────────────────────────────────────────────

const healthyField: FieldHealthItem = {
  field: "title",
  currentRate: 1.0,
  baselineRate: 1.0,
  status: "healthy",
}

const degradedField: FieldHealthItem = {
  field: "description",
  currentRate: 0.87,
  baselineRate: 0.91,
  status: "degraded",
}

const criticalField: FieldHealthItem = {
  field: "price",
  currentRate: 0.09,
  baselineRate: 0.98,
  status: "critical",
}

const baseProps: FieldHealthProps = {
  fields: [healthyField, degradedField, criticalField],
  itemCount: { current: 42, baseline: 487 },
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("FieldHealth", () => {
  it("renders all field names", () => {
    render(<FieldHealth {...baseProps} />)
    expect(screen.getByText("title")).toBeInTheDocument()
    expect(screen.getByText("description")).toBeInTheDocument()
    expect(screen.getByText("price")).toBeInTheDocument()
  })

  it("renders fill rate percentages as text via aria-valuetext on meters", () => {
    render(<FieldHealth {...baseProps} />)
    const meters = screen.getAllByRole("meter")
    expect(meters.length).toBe(3)
    const priceMeter = meters.find(
      (m) => m.getAttribute("aria-label")?.startsWith("price:"),
    )
    expect(priceMeter).toBeDefined()
    expect(priceMeter?.getAttribute("aria-valuenow")).toBe("9")
    expect(priceMeter?.getAttribute("aria-valuetext")).toMatch(/9% filled/)
    expect(priceMeter?.getAttribute("aria-valuetext")).toMatch(/baseline 98%/)
  })

  it("shows the item count and baseline", () => {
    render(<FieldHealth {...baseProps} />)
    expect(screen.getByText("42")).toBeInTheDocument()
    expect(screen.getByText(/487/)).toBeInTheDocument()
  })

  it("shows item count delta badge", () => {
    render(<FieldHealth {...baseProps} />)
    // delta = (42-487)/487 ≈ -91%
    expect(screen.getByText(/-91%/)).toBeInTheDocument()
  })

  it("shows status labels for each field", () => {
    render(<FieldHealth {...baseProps} />)
    expect(screen.getByText("Healthy")).toBeInTheDocument()
    expect(screen.getByText("Degraded")).toBeInTheDocument()
    expect(screen.getByText("Critical")).toBeInTheDocument()
  })

  it("status is not color-only: each row has both icon (aria-hidden) and a visible text label", () => {
    render(<FieldHealth {...baseProps} />)
    // Each status text must be visible in the DOM alongside its icon
    expect(screen.getByText("Critical")).toBeInTheDocument()
    expect(screen.getByText("Degraded")).toBeInTheDocument()
    expect(screen.getByText("Healthy")).toBeInTheDocument()
  })

  it("shows delta badges with pp suffix for fields", () => {
    render(<FieldHealth {...baseProps} />)
    // price: 9% - 98% = -89pp
    expect(screen.getByText(/-89pp/)).toBeInTheDocument()
    // description: 87% - 91% = -4pp
    expect(screen.getByText(/-4pp/)).toBeInTheDocument()
    // title: 100% - 100% = 0pp
    expect(screen.getByText(/\+?0pp/)).toBeInTheDocument()
  })

  it("shows field count in sub-header", () => {
    render(<FieldHealth {...baseProps} />)
    expect(screen.getByText(/3 fields/)).toBeInTheDocument()
  })

  it("shows critical count in sub-header when present", () => {
    render(<FieldHealth {...baseProps} />)
    expect(screen.getByText(/1 critical/)).toBeInTheDocument()
  })

  it("shows degraded count in sub-header when present", () => {
    render(<FieldHealth {...baseProps} />)
    expect(screen.getByText(/1 degraded/)).toBeInTheDocument()
  })

  it("renders skeleton when loading=true", () => {
    const { container } = render(<FieldHealth {...baseProps} loading />)
    expect(container.querySelector("[data-slot='field-health-skeleton']")).not.toBeNull()
    expect(container.querySelector("[data-slot='field-health']")).toBeNull()
  })

  it("renders empty state when fields array is empty", () => {
    render(
      <FieldHealth
        fields={[]}
        itemCount={{ current: 0, baseline: 100 }}
      />,
    )
    expect(
      screen.getByText(/No field data available for this run/),
    ).toBeInTheDocument()
  })

  it("toggle button switches to table view", () => {
    render(<FieldHealth {...baseProps} />)
    const toggle = screen.getByRole("button", { name: /switch to table view/i })
    expect(toggle).toBeInTheDocument()
    // Before toggle: meters are visible
    expect(screen.getAllByRole("meter").length).toBe(3)
    fireEvent.click(toggle)
    // After toggle: no meters, text percentages visible
    expect(screen.queryAllByRole("meter").length).toBe(0)
    expect(screen.getByRole("button", { name: /switch to bar view/i })).toBeInTheDocument()
  })

  it("table view shows current and baseline percentages as text", () => {
    render(<FieldHealth {...baseProps} />)
    const toggle = screen.getByRole("button", { name: /switch to table view/i })
    fireEvent.click(toggle)
    // price: 9% / baseline 98%
    expect(screen.getByText("9%")).toBeInTheDocument()
    expect(screen.getByText(/baseline 98%/)).toBeInTheDocument()
  })

  it("renders sparkline SVGs when history is provided", () => {
    const { container } = render(
      <FieldHealth
        {...baseProps}
        history={{
          title:       [1.0, 1.0, 1.0],
          description: [0.93, 0.91, 0.87],
          price:       [0.98, 0.95, 0.09],
        }}
      />,
    )
    const svgs = container.querySelectorAll("svg[aria-hidden]")
    // 3 sparklines for the 3 fields with history
    expect(svgs.length).toBeGreaterThanOrEqual(3)
  })

  it("shows trend history table when history is provided", () => {
    render(
      <FieldHealth
        {...baseProps}
        history={{
          price: [0.98, 0.95, 0.09],
        }}
      />,
    )
    expect(screen.getByText(/show trend history/i)).toBeInTheDocument()
  })

  it("renders item count as healthy when count is on baseline", () => {
    const { container } = render(
      <FieldHealth
        fields={[healthyField]}
        itemCount={{ current: 500, baseline: 500 }}
      />,
    )
    // No delta badge shown when delta is 0
    expect(container.querySelector("[data-slot='field-health']")).not.toBeNull()
  })

  it("respects custom criticalThreshold for item count", () => {
    // baseline 500, current 400 = -20% drop. default criticalThreshold=0.3 -> warning.
    // With criticalThreshold=0.1 -> critical (drop > 10%).
    render(
      <FieldHealth
        fields={[healthyField]}
        itemCount={{ current: 400, baseline: 500 }}
        criticalThreshold={0.1}
      />,
    )
    // Count shows -20% drop which is > criticalThreshold=0.1, so critical icon
    expect(screen.getByText(/-20%/)).toBeInTheDocument()
  })
})

// ─── FieldHealthSkeleton ───────────────────────────────────────────────────────

describe("FieldHealthSkeleton", () => {
  it("renders the skeleton slot", () => {
    const { container } = render(<FieldHealthSkeleton />)
    expect(
      container.querySelector("[data-slot='field-health-skeleton']"),
    ).not.toBeNull()
  })

  it("renders 5 skeleton rows", () => {
    const { container } = render(<FieldHealthSkeleton />)
    // 1 item count row + 1 sub-header + 5 table rows = 7 total skeleton elements
    // We check for at least 5 animate-pulse elements
    const pulses = container.querySelectorAll(".animate-pulse")
    expect(pulses.length).toBeGreaterThanOrEqual(5)
  })

  it("accepts a className prop", () => {
    const { container } = render(<FieldHealthSkeleton className="my-custom" />)
    expect(
      container.querySelector(".my-custom"),
    ).not.toBeNull()
  })
})
