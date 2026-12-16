import { describe, expect, it, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import {
  ProxyHealth,
  ProxyHealthSkeleton,
} from "@/registry/datacn/ui/proxy-health"
import type {
  ProxyHealthProps,
  ProxySummary,
  ProxyGroup,
  DeadProxy,
} from "@/registry/datacn/ui/proxy-health"

// ─── Shared fixture ───────────────────────────────────────────────────────────

const summary: ProxySummary = {
  total: 100,
  alive: 80,
  dead: 12,
  coolingDown: 8,
  successRate: 0.95,
}

const groups: ProxyGroup[] = [
  {
    name: "us-east",
    alive: 28,
    total: 30,
    successRate: 0.97,
    medianLatencyMs: 420,
    blockRate: 0.02,
    captchaRate: 0.01,
    bandwidthGb: 12.4,
  },
  {
    name: "eu-central",
    alive: 24,
    total: 30,
    successRate: 0.63,
    medianLatencyMs: 2140,
    blockRate: 0.21,
    captchaRate: 0.09,
    bandwidthGb: 6.3,
  },
]

const deadProxies: DeadProxy[] = [
  { id: "px-eu-07", lastError: "Connection refused", lastSeen: "2026-12-17T08:00:00Z" },
  { id: "px-eu-13", lastError: "ETIMEDOUT after 30s", lastSeen: "2026-12-17T07:00:00Z" },
]

const baseProps: ProxyHealthProps = { summary, groups }

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("ProxyHealth", () => {
  describe("pool summary", () => {
    it("renders total, alive, dead and cooling down counts", () => {
      render(<ProxyHealth {...baseProps} />)
      expect(screen.getByText("100")).toBeInTheDocument()
      expect(screen.getByText("80")).toBeInTheDocument()
      expect(screen.getByText("12")).toBeInTheDocument()
      expect(screen.getByText("8")).toBeInTheDocument()
    })

    it("renders the overall success rate meter", () => {
      render(<ProxyHealth {...baseProps} />)
      const meter = screen.getByRole("meter", {
        name: /Overall pool success rate/i,
      })
      expect(meter).toBeInTheDocument()
      expect(meter.getAttribute("aria-valuenow")).toBe("95")
    })

    it("does not show 'Below target' when success rate is at or above warnBelow", () => {
      render(<ProxyHealth {...baseProps} successWarnBelow={0.9} />)
      expect(screen.queryByText("Below target")).toBeNull()
    })

    it("shows 'Below target' when pool success rate falls below successWarnBelow", () => {
      render(
        <ProxyHealth
          {...baseProps}
          summary={{ ...summary, successRate: 0.75 }}
          successWarnBelow={0.9}
        />,
      )
      expect(screen.getByText("Below target")).toBeInTheDocument()
    })
  })

  describe("empty state", () => {
    it("renders empty message when total is 0", () => {
      render(
        <ProxyHealth
          {...baseProps}
          summary={{ total: 0, alive: 0, dead: 0, coolingDown: 0, successRate: 0 }}
        />,
      )
      expect(screen.getByText("No proxies reported yet")).toBeInTheDocument()
    })
  })

  describe("loading state", () => {
    it("renders the skeleton when loading=true", () => {
      const { container } = render(<ProxyHealth {...baseProps} loading />)
      expect(
        container.querySelector("[data-slot='proxy-health-skeleton']"),
      ).not.toBeNull()
      expect(container.querySelector("[data-slot='proxy-health']")).toBeNull()
    })
  })

  describe("groups table", () => {
    it("renders all group names", () => {
      render(<ProxyHealth {...baseProps} />)
      expect(screen.getByText("us-east")).toBeInTheDocument()
      expect(screen.getByText("eu-central")).toBeInTheDocument()
    })

    it("renders per-group success rate meters", () => {
      render(<ProxyHealth {...baseProps} />)
      const meters = screen.getAllByRole("meter", { name: /success rate/ })
      // 2 groups + 1 overall = 3 meters
      expect(meters.length).toBeGreaterThanOrEqual(3)
    })

    it("flags weak groups with 'Weak' text label when below successWarnBelow", () => {
      render(<ProxyHealth {...baseProps} successWarnBelow={0.9} />)
      // eu-central has 0.63 successRate — should be flagged
      expect(screen.getByText("Weak")).toBeInTheDocument()
      // us-east has 0.97 — should not be flagged
      const weakLabels = screen.getAllByText("Weak")
      expect(weakLabels).toHaveLength(1)
    })

    it("does not flag groups above successWarnBelow", () => {
      render(<ProxyHealth {...baseProps} successWarnBelow={0.5} />)
      expect(screen.queryByText("Weak")).toBeNull()
    })

    it("renders latency values for each group", () => {
      render(<ProxyHealth {...baseProps} />)
      expect(screen.getByText("420ms")).toBeInTheDocument()
      expect(screen.getByText("2.1s")).toBeInTheDocument()
    })

    it("renders block and captcha rates as percentages", () => {
      render(<ProxyHealth {...baseProps} />)
      // eu-central blockRate 0.21 -> 21%, captchaRate 0.09 -> 9%
      expect(screen.getByText("21%")).toBeInTheDocument()
      expect(screen.getByText("9%")).toBeInTheDocument()
    })
  })

  describe("bandwidth CreditMeter", () => {
    it("renders CreditMeter when bandwidth prop is provided", () => {
      render(
        <ProxyHealth
          {...baseProps}
          bandwidth={{ usedGb: 35.7, budgetGb: 100 }}
        />,
      )
      // CreditMeter renders a meter role
      const meters = screen.getAllByRole("meter")
      const bandwidthMeter = meters.find((m) =>
        m.getAttribute("aria-label")?.toLowerCase().includes("bandwidth"),
      )
      expect(bandwidthMeter).toBeDefined()
    })

    it("does not render bandwidth section when prop is absent", () => {
      render(<ProxyHealth {...baseProps} />)
      const meters = screen.getAllByRole("meter")
      const bandwidthMeter = meters.find((m) =>
        m.getAttribute("aria-label")?.toLowerCase().includes("bandwidth"),
      )
      expect(bandwidthMeter).toBeUndefined()
    })
  })

  describe("dead proxy list", () => {
    it("does not render dead proxy section when deadProxies is empty or absent", () => {
      render(<ProxyHealth {...baseProps} />)
      expect(screen.queryByText("Dead proxies")).toBeNull()
    })

    it("renders collapsible header with count badge when deadProxies provided", () => {
      render(<ProxyHealth {...baseProps} deadProxies={deadProxies} />)
      expect(screen.getByText("Dead proxies")).toBeInTheDocument()
      expect(screen.getByText("2")).toBeInTheDocument()
    })

    it("list is collapsed by default and expands on click", () => {
      render(<ProxyHealth {...baseProps} deadProxies={deadProxies} />)
      // Rows should not be visible initially
      expect(screen.queryByText("px-eu-07")).toBeNull()

      const trigger = screen.getByRole("button", { name: /Dead proxies/i })
      fireEvent.click(trigger)

      expect(screen.getByText("px-eu-07")).toBeInTheDocument()
      expect(screen.getByText("px-eu-13")).toBeInTheDocument()
    })

    it("shows last error text after expanding", () => {
      render(<ProxyHealth {...baseProps} deadProxies={deadProxies} />)
      fireEvent.click(screen.getByRole("button", { name: /Dead proxies/i }))
      expect(screen.getByText("Connection refused")).toBeInTheDocument()
    })

    it("calls onRetire with selected proxy IDs when retire button clicked", () => {
      const onRetire = vi.fn()
      render(
        <ProxyHealth
          {...baseProps}
          deadProxies={deadProxies}
          onRetire={onRetire}
        />,
      )
      fireEvent.click(screen.getByRole("button", { name: /Dead proxies/i }))

      const checkbox = screen.getByLabelText("Select proxy px-eu-07 for retirement")
      fireEvent.click(checkbox)

      const retireBtn = screen.getByRole("button", { name: /Retire selected/i })
      fireEvent.click(retireBtn)

      expect(onRetire).toHaveBeenCalledWith(["px-eu-07"])
    })

    it("caps initial visible rows and shows a show-more button when list exceeds page size", () => {
      const manyDead: DeadProxy[] = Array.from({ length: 8 }, (_, i) => ({
        id: `px-${i}`,
        lastError: "ETIMEDOUT",
        lastSeen: "2026-12-17T08:00:00Z",
      }))
      render(<ProxyHealth {...baseProps} deadProxies={manyDead} />)
      fireEvent.click(screen.getByRole("button", { name: /Dead proxies/i }))

      // Only first 5 visible
      expect(screen.getByText("px-0")).toBeInTheDocument()
      expect(screen.queryByText("px-5")).toBeNull()

      // Show more button present
      expect(screen.getByText(/Show \d+ more/)).toBeInTheDocument()
    })
  })

  describe("refresh button", () => {
    it("renders Refresh button when onRefresh is provided", () => {
      render(<ProxyHealth {...baseProps} onRefresh={() => {}} />)
      expect(screen.getByRole("button", { name: /Refresh/i })).toBeInTheDocument()
    })

    it("calls onRefresh when clicked", () => {
      const onRefresh = vi.fn()
      render(<ProxyHealth {...baseProps} onRefresh={onRefresh} />)
      fireEvent.click(screen.getByRole("button", { name: /Refresh/i }))
      expect(onRefresh).toHaveBeenCalledOnce()
    })

    it("does not render Refresh button when onRefresh is absent", () => {
      render(<ProxyHealth {...baseProps} />)
      expect(screen.queryByRole("button", { name: /Refresh/i })).toBeNull()
    })
  })
})

describe("ProxyHealthSkeleton", () => {
  it("renders with correct data-slot", () => {
    const { container } = render(<ProxyHealthSkeleton />)
    expect(
      container.querySelector("[data-slot='proxy-health-skeleton']"),
    ).not.toBeNull()
  })

  it("accepts a className prop", () => {
    const { container } = render(<ProxyHealthSkeleton className="custom-class" />)
    expect(
      container.querySelector(".custom-class"),
    ).not.toBeNull()
  })
})
