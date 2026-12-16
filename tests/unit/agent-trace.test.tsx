import { describe, expect, it, vi, beforeEach } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import {
  AgentTrace,
  AgentTraceSkeleton,
  summarizeSteps,
} from "@/registry/datacn/ui/agent-trace"
import type { AgentStep } from "@/registry/datacn/ui/agent-trace"

// jsdom does not implement matchMedia; provide a stub
beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockReturnValue({ matches: false }),
  })
})

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const toolStep: AgentStep = {
  id: "tool-1",
  kind: "tool",
  title: "fetch_html",
  status: "success",
  durationMs: 820,
  toolName: "fetch_html",
  toolInput: { url: "https://example.com", timeout: 5000 },
  toolOutput: { status: 200, bytes: 12000 },
}

const extractStep: AgentStep = {
  id: "extract-1",
  kind: "extract",
  title: "Extracted fields",
  status: "success",
  durationMs: 10,
  fields: {
    name: { value: "Widget Pro", selector: "h1" },
    price: { value: 49.99, selector: ".price" },
    in_stock: { value: true },
  },
}

const modelStep: AgentStep = {
  id: "model-1",
  kind: "model",
  title: "Extract product fields",
  status: "success",
  durationMs: 940,
  modelName: "gpt-4o-mini",
  tokens: { input: 1200, output: 280 },
  costUsd: 0.00028,
}

const errorToolStep: AgentStep = {
  id: "tool-err",
  kind: "tool",
  title: "fetch_html (attempt 1)",
  status: "error",
  durationMs: 400,
  toolInput: { url: "https://example.com" },
  toolOutput: { error: "ETIMEDOUT" },
}

const pageStep: AgentStep = {
  id: "page-1",
  kind: "page",
  title: "Product page",
  status: "success",
  url: "https://example.com/products/widget",
  durationMs: 1770,
  children: [toolStep, modelStep, extractStep],
}

const rootStep: AgentStep = {
  id: "agent-1",
  kind: "agent",
  title: "Scrape product listing",
  status: "success",
  durationMs: 3200,
  children: [pageStep, errorToolStep],
}

// ─── summarizeSteps (pure) ────────────────────────────────────────────────────

describe("summarizeSteps", () => {
  it("counts all steps recursively", () => {
    const summary = summarizeSteps([rootStep])
    // agent-1 + page-1 + tool-1 + model-1 + extract-1 + tool-err = 6
    expect(summary.totalSteps).toBe(6)
  })

  it("sums durationMs across the tree", () => {
    const summary = summarizeSteps([rootStep])
    // 3200 + 1770 + 820 + 940 + 10 + 400 = 7140
    expect(summary.durationMs).toBe(7140)
  })

  it("sums token counts from model steps", () => {
    const summary = summarizeSteps([rootStep])
    expect(summary.tokens.input).toBe(1200)
    expect(summary.tokens.output).toBe(280)
  })

  it("sums costUsd from all steps", () => {
    const summary = summarizeSteps([rootStep])
    expect(summary.costUsd).toBeCloseTo(0.00028)
  })

  it("handles steps with no tokens or cost", () => {
    const summary = summarizeSteps([toolStep])
    expect(summary.tokens.input).toBe(0)
    expect(summary.tokens.output).toBe(0)
    expect(summary.costUsd).toBe(0)
  })

  it("handles empty array", () => {
    const summary = summarizeSteps([])
    expect(summary.totalSteps).toBe(0)
    expect(summary.durationMs).toBe(0)
    expect(summary.costUsd).toBe(0)
  })

  it("handles multiple root steps", () => {
    const s1: AgentStep = { id: "s1", kind: "tool", title: "A", status: "success", costUsd: 0.001 }
    const s2: AgentStep = { id: "s2", kind: "tool", title: "B", status: "success", costUsd: 0.002 }
    const summary = summarizeSteps([s1, s2])
    expect(summary.totalSteps).toBe(2)
    expect(summary.costUsd).toBeCloseTo(0.003)
  })
})

// ─── Empty state ──────────────────────────────────────────────────────────────

describe("AgentTrace empty state", () => {
  it("renders the empty message when steps is empty", () => {
    render(<AgentTrace steps={[]} />)
    expect(screen.getByText("No steps recorded.")).toBeInTheDocument()
  })
})

// ─── Loading state ────────────────────────────────────────────────────────────

describe("AgentTrace loading state", () => {
  it("renders the skeleton when loading=true", () => {
    const { container } = render(<AgentTrace steps={[]} loading />)
    // Skeleton uses animate-pulse divs
    const skeletons = container.querySelectorAll("[data-slot=skeleton]")
    expect(skeletons.length).toBeGreaterThan(0)
  })

  it("does not render the empty state when loading=true", () => {
    render(<AgentTrace steps={[]} loading />)
    expect(screen.queryByText("No steps recorded.")).not.toBeInTheDocument()
  })

  it("AgentTraceSkeleton renders independently", () => {
    const { container } = render(<AgentTraceSkeleton />)
    const skeletons = container.querySelectorAll("[data-slot=skeleton]")
    expect(skeletons.length).toBeGreaterThan(0)
  })
})

// ─── Step tree rendering ──────────────────────────────────────────────────────

describe("AgentTrace step tree", () => {
  it("renders root step titles", () => {
    render(<AgentTrace steps={[rootStep]} />)
    expect(screen.getByText("Scrape product listing")).toBeInTheDocument()
  })

  it("renders each step kind with a treeitem role", () => {
    render(<AgentTrace steps={[rootStep]} defaultExpanded />)
    const items = screen.getAllByRole("treeitem")
    expect(items.length).toBeGreaterThan(0)
  })

  it("includes sr-only status labels", () => {
    render(<AgentTrace steps={[errorToolStep]} />)
    expect(screen.getByText(/Error:/)).toBeInTheDocument()
  })

  it("renders error step with error status label", () => {
    render(<AgentTrace steps={[errorToolStep]} />)
    expect(screen.getByText(/Error:/)).toBeInTheDocument()
    expect(screen.getByText("fetch_html (attempt 1)")).toBeInTheDocument()
  })

  it("renders a warning step with Warning label", () => {
    const warnStep: AgentStep = {
      id: "w1",
      kind: "tool",
      title: "slow_request",
      status: "warning",
    }
    render(<AgentTrace steps={[warnStep]} />)
    expect(screen.getByText(/Warning:/)).toBeInTheDocument()
  })

  it("shows duration in TraceDescription for a step with durationMs", () => {
    render(<AgentTrace steps={[toolStep]} />)
    expect(screen.getByText("820ms")).toBeInTheDocument()
  })

  it("shows formatted tokens for model steps", () => {
    render(<AgentTrace steps={[modelStep]} />)
    // 1200 + 280 = 1480 → "1.5k tkn"
    expect(screen.getByText(/tkn/)).toBeInTheDocument()
  })

  it("shows formatted cost for model steps", () => {
    render(<AgentTrace steps={[modelStep]} />)
    expect(screen.getByText(/\$0\.0002/)).toBeInTheDocument()
  })

  it("uses custom formatCost when provided", () => {
    render(
      <AgentTrace
        steps={[modelStep]}
        formatCost={(usd) => `${(usd * 100).toFixed(3)}¢`}
      />,
    )
    expect(screen.getByText(/¢/)).toBeInTheDocument()
  })
})

// ─── Expand / collapse ────────────────────────────────────────────────────────

describe("AgentTrace expand/collapse", () => {
  it("collapses children by default (defaultExpanded=false)", () => {
    render(<AgentTrace steps={[rootStep]} />)
    // Child page title should not be visible unless expanded
    // (it's in DOM with keepMounted but treeitem is collapsed)
    const triggerButtons = screen.getAllByRole("button")
    // Root step should have a collapsed trigger
    expect(triggerButtons.length).toBeGreaterThan(0)
    const rootTrigger = triggerButtons.find((b) =>
      b.textContent?.includes("Scrape product listing"),
    )
    expect(rootTrigger).toBeDefined()
    expect(rootTrigger?.getAttribute("aria-expanded")).toBe("false")
  })

  it("expands all collapsible steps when defaultExpanded=true", () => {
    render(<AgentTrace steps={[rootStep]} defaultExpanded />)
    const expanded = screen
      .getAllByRole("treeitem")
      .filter((el) => el.getAttribute("aria-expanded") === "true")
    expect(expanded.length).toBeGreaterThan(0)
  })

  it("toggles open state when trigger is clicked", () => {
    render(<AgentTrace steps={[rootStep]} />)
    const triggerButtons = screen.getAllByRole("button")
    const rootTrigger = triggerButtons.find((b) =>
      b.textContent?.includes("Scrape product listing"),
    )
    expect(rootTrigger).toBeDefined()
    expect(rootTrigger?.getAttribute("aria-expanded")).toBe("false")
    fireEvent.click(rootTrigger!)
    expect(rootTrigger?.getAttribute("aria-expanded")).toBe("true")
    fireEvent.click(rootTrigger!)
    expect(rootTrigger?.getAttribute("aria-expanded")).toBe("false")
  })

  it("shows tool detail panel content when expanded (keepMounted)", () => {
    render(<AgentTrace steps={[toolStep]} defaultExpanded />)
    // JsonViewer renders the tool input/output labels
    expect(screen.getByText("Input")).toBeInTheDocument()
    expect(screen.getByText("Output")).toBeInTheDocument()
  })

  it("shows extract field grid when extract step is expanded", () => {
    render(<AgentTrace steps={[extractStep]} defaultExpanded />)
    expect(screen.getByText("name")).toBeInTheDocument()
    expect(screen.getByText("price")).toBeInTheDocument()
    expect(screen.getByText("in_stock")).toBeInTheDocument()
  })

  it("shows selector column in field grid when selectors are present", () => {
    render(<AgentTrace steps={[extractStep]} defaultExpanded />)
    expect(screen.getByText("Selector")).toBeInTheDocument()
    expect(screen.getByText("h1")).toBeInTheDocument()
  })

  it("shows model token breakdown when model step is expanded", () => {
    render(<AgentTrace steps={[modelStep]} defaultExpanded />)
    expect(screen.getByText("gpt-4o-mini")).toBeInTheDocument()
    expect(screen.getByText(/1,200 tokens/)).toBeInTheDocument()
    expect(screen.getByText(/280 tokens/)).toBeInTheDocument()
  })
})

// ─── Replay mode ──────────────────────────────────────────────────────────────

describe("AgentTrace replay mode", () => {
  const flatSteps: AgentStep[] = [
    { id: "s1", kind: "agent", title: "Step one", status: "success" },
    { id: "s2", kind: "tool", title: "Step two", status: "success" },
    { id: "s3", kind: "model", title: "Step three", status: "success" },
  ]

  it("renders replay controls when replay=true", () => {
    render(<AgentTrace steps={flatSteps} replay />)
    expect(screen.getByRole("toolbar", { name: "Replay controls" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Previous step" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Next step" })).toBeInTheDocument()
  })

  it("does not render replay controls when replay=false", () => {
    render(<AgentTrace steps={flatSteps} />)
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
  })

  it("Previous button is disabled at the first step", () => {
    render(<AgentTrace steps={flatSteps} replay />)
    expect(screen.getByRole("button", { name: "Previous step" })).toBeDisabled()
  })

  it("Next button is disabled at the last step after advancing", () => {
    render(<AgentTrace steps={flatSteps} replay />)
    const next = screen.getByRole("button", { name: "Next step" })
    fireEvent.click(next) // step 2
    fireEvent.click(next) // step 3 (last)
    expect(next).toBeDisabled()
  })

  it("displays the step counter", () => {
    render(<AgentTrace steps={flatSteps} replay />)
    expect(screen.getByText("1 / 3")).toBeInTheDocument()
  })

  it("advances the counter when Next is clicked", () => {
    render(<AgentTrace steps={flatSteps} replay />)
    fireEvent.click(screen.getByRole("button", { name: "Next step" }))
    expect(screen.getByText("2 / 3")).toBeInTheDocument()
  })

  it("calls onStepChange when Next is clicked", () => {
    const onChange = vi.fn()
    render(<AgentTrace steps={flatSteps} replay onStepChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Next step" }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ id: "s2" }))
  })

  it("calls onStepChange when Previous is clicked after advancing", () => {
    const onChange = vi.fn()
    render(<AgentTrace steps={flatSteps} replay onStepChange={onChange} />)
    const next = screen.getByRole("button", { name: "Next step" })
    fireEvent.click(next)
    onChange.mockClear()
    fireEvent.click(screen.getByRole("button", { name: "Previous step" }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ id: "s1" }))
  })

  it("advances on ArrowRight key", () => {
    const { container } = render(<AgentTrace steps={flatSteps} replay />)
    fireEvent.keyDown(container.firstChild!, { key: "ArrowRight" })
    expect(screen.getByText("2 / 3")).toBeInTheDocument()
  })

  it("goes back on ArrowLeft key after advancing", () => {
    const { container } = render(<AgentTrace steps={flatSteps} replay />)
    fireEvent.keyDown(container.firstChild!, { key: "ArrowRight" })
    fireEvent.keyDown(container.firstChild!, { key: "ArrowLeft" })
    expect(screen.getByText("1 / 3")).toBeInTheDocument()
  })
})
