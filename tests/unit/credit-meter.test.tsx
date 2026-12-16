import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { CreditMeter, CreditMeterSkeleton } from "@/registry/datacn/ui/credit-meter"

describe("CreditMeter", () => {
  it("renders a meter role with correct aria attributes", () => {
    render(<CreditMeter used={500} total={1000} label="Credits" />)
    const meter = screen.getByRole("meter")
    expect(meter).toBeInTheDocument()
    expect(meter.getAttribute("aria-valuenow")).toBe("500")
    expect(meter.getAttribute("aria-valuemin")).toBe("0")
    expect(meter.getAttribute("aria-valuemax")).toBe("1000")
  })

  it("shows the percentage", () => {
    render(<CreditMeter used={700} total={1000} />)
    expect(screen.getByText("70% used")).toBeInTheDocument()
  })

  it("applies success tone at low usage", () => {
    const { container } = render(<CreditMeter used={100} total={1000} />)
    const bar = container.querySelector("[data-slot='credit-meter'] .bg-success")
    expect(bar).not.toBeNull()
  })

  it("applies warning tone at >=70% usage", () => {
    const { container } = render(<CreditMeter used={750} total={1000} />)
    const bar = container.querySelector("[data-slot='credit-meter'] .bg-warning")
    expect(bar).not.toBeNull()
  })

  it("applies error tone at >=90% usage", () => {
    const { container } = render(<CreditMeter used={950} total={1000} />)
    const bar = container.querySelector("[data-slot='credit-meter'] .bg-error")
    expect(bar).not.toBeNull()
  })

  it("formats values as currency when format=currency", () => {
    render(<CreditMeter used={87.5} total={100} format="currency" />)
    expect(screen.getByText(/\$87\.50/)).toBeInTheDocument()
  })

  it("formats values with units when format=units", () => {
    render(<CreditMeter used={500} total={1000} unit="MB" />)
    expect(screen.getByText(/500 MB/)).toBeInTheDocument()
  })

  it("accepts a custom format function", () => {
    render(<CreditMeter used={5} total={10} format={(v) => `${v} req`} />)
    expect(screen.getByText(/5 req/)).toBeInTheDocument()
  })

  it("shows the label", () => {
    render(<CreditMeter used={0} total={100} label="API quota" />)
    expect(screen.getByText("API quota")).toBeInTheDocument()
  })

  it("shows resetsOn text", () => {
    render(<CreditMeter used={0} total={100} resetsOn="Jan 1, 2027" />)
    expect(screen.getByText(/Resets Jan 1, 2027/)).toBeInTheDocument()
  })

  it("respects custom warningThreshold", () => {
    const { container } = render(<CreditMeter used={650} total={1000} warningThreshold={0.6} />)
    const bar = container.querySelector("[data-slot='credit-meter'] .bg-warning")
    expect(bar).not.toBeNull()
  })

  it("caps bar at 100% when used > total", () => {
    const { container } = render(<CreditMeter used={1500} total={1000} />)
    const bar = container.querySelector("[data-slot='credit-meter'] div[style]") as HTMLElement
    expect(bar.style.width).toBe("100%")
  })

  it("renders skeleton when loading=true", () => {
    const { container } = render(<CreditMeter used={500} total={1000} loading />)
    expect(container.querySelector("[data-slot='credit-meter-skeleton']")).not.toBeNull()
    expect(container.querySelector("[role='status']")).not.toBeNull()
    expect(screen.queryByRole("meter")).toBeNull()
  })

  it("renders content when loading is not set", () => {
    render(<CreditMeter used={500} total={1000} />)
    expect(screen.getByRole("meter")).toBeInTheDocument()
  })
})

describe("CreditMeterSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    const { container } = render(<CreditMeterSkeleton />)
    const el = container.querySelector("[role='status']")
    expect(el).not.toBeNull()
    expect(el?.getAttribute("aria-busy")).toBe("true")
  })
})
