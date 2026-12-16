import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import {
  AlertRules,
  AlertRulesSkeleton,
  describeRule,
} from "@/registry/datacn/ui/alert-rules"
import type { AlertRule } from "@/registry/datacn/ui/alert-rules"

// ─── describeRule unit tests ───────────────────────────────────────────────────

describe("describeRule", () => {
  const base: AlertRule = {
    id:             "r1",
    name:           "Test rule",
    enabled:        true,
    condition:      { type: "run_failed" },
    scope:          { all: true, scraperIds: [] },
    channels:       [{ kind: "slack", target: "#alerts" }],
    cooldownMinutes: 60,
    mutedUntil:     null,
  }

  it("describes run_failed", () => {
    const result = describeRule(base)
    expect(result).toContain("a run fails")
    expect(result).toContain("Slack #alerts")
    expect(result).toContain("1 hour")
  })

  it("describes item_count_drop with threshold and window", () => {
    const rule: AlertRule = {
      ...base,
      condition: { type: "item_count_drop", threshold: 50, baselineWindow: 7 },
    }
    const result = describeRule(rule)
    expect(result).toContain("50%")
    expect(result).toContain("7-run median")
  })

  it("uses default threshold when undefined for item_count_drop", () => {
    const rule: AlertRule = {
      ...base,
      condition: { type: "item_count_drop" },
    }
    const result = describeRule(rule)
    expect(result).toContain("50%")
    expect(result).toContain("7-run median")
  })

  it("describes field_fill_rate_below with field name", () => {
    const rule: AlertRule = {
      ...base,
      condition: { type: "field_fill_rate_below", threshold: 80, field: "price" },
    }
    const result = describeRule(rule)
    expect(result).toContain('"price"')
    expect(result).toContain("80%")
  })

  it("describes run_duration_exceeded", () => {
    const rule: AlertRule = {
      ...base,
      condition: { type: "run_duration_exceeded", value: 30 },
    }
    const result = describeRule(rule)
    expect(result).toContain("30 minutes")
  })

  it("describes cost_above", () => {
    const rule: AlertRule = {
      ...base,
      condition: { type: "cost_above", value: 2.5 },
    }
    const result = describeRule(rule)
    expect(result).toContain("$2.5")
  })

  it("formats 60 min cooldown as 1 hour", () => {
    const result = describeRule({ ...base, cooldownMinutes: 60 })
    expect(result).toMatch(/1 hour/)
  })

  it("formats 30 min cooldown in minutes", () => {
    const result = describeRule({ ...base, cooldownMinutes: 30 })
    expect(result).toMatch(/30 minutes/)
  })

  it("formats 120 min cooldown as 2 hours", () => {
    const result = describeRule({ ...base, cooldownMinutes: 120 })
    expect(result).toMatch(/2 hours/)
  })

  it("lists multiple channel kinds", () => {
    const rule: AlertRule = {
      ...base,
      channels: [
        { kind: "slack", target: "#ops" },
        { kind: "email", target: "dev@example.com" },
      ],
    }
    const result = describeRule(rule)
    expect(result).toContain("Slack #ops")
    expect(result).toContain("Email dev@example.com")
  })

  it("describes no channels", () => {
    const rule: AlertRule = { ...base, channels: [] }
    const result = describeRule(rule)
    expect(result).toContain("no channels")
  })
})

// ─── Component tests ───────────────────────────────────────────────────────────

const sampleRules: AlertRule[] = [
  {
    id:             "rule-01",
    name:           "Product scraper health",
    enabled:        true,
    condition:      { type: "item_count_drop", threshold: 50, baselineWindow: 7 },
    scope:          { all: false, scraperIds: ["s1"] },
    channels:       [{ kind: "slack", target: "#scraper-alerts" }],
    cooldownMinutes: 120,
    mutedUntil:     null,
  },
  {
    id:             "rule-02",
    name:           "Run failure",
    enabled:        false,
    condition:      { type: "run_failed" },
    scope:          { all: true, scraperIds: [] },
    channels:       [{ kind: "email", target: "ops@example.com" }],
    cooldownMinutes: 30,
    mutedUntil:     null,
  },
]

describe("AlertRules", () => {
  it("renders loading skeleton when loading=true", () => {
    render(<AlertRules loading />)
    const el = document.querySelector("[data-slot='alert-rules-skeleton']")
    expect(el).not.toBeNull()
    expect(el?.getAttribute("aria-busy")).toBe("true")
  })

  it("renders empty state when no rules provided", () => {
    render(<AlertRules defaultValue={[]} />)
    expect(screen.getByText(/No alert rules yet/i)).toBeInTheDocument()
  })

  it("shows add rule button in empty state", () => {
    render(<AlertRules defaultValue={[]} />)
    expect(screen.getAllByRole("button", { name: /add rule/i }).length).toBeGreaterThan(0)
  })

  it("renders rule names when rules provided", () => {
    render(<AlertRules value={sampleRules} onChange={vi.fn()} />)
    expect(screen.getByText("Product scraper health")).toBeInTheDocument()
    expect(screen.getByText("Run failure")).toBeInTheDocument()
  })

  it("renders enabled state for each rule via switch", () => {
    render(<AlertRules value={sampleRules} onChange={vi.fn()} />)
    const enabledSwitch = screen.getByRole("switch", {
      name: /enable.*Product scraper health|Product scraper health/i,
    })
    expect(enabledSwitch).toBeDefined()
  })

  it("calls onChange when rule is toggled", async () => {
    const onChange = vi.fn()
    render(<AlertRules value={sampleRules} onChange={onChange} />)
    // Find the switch for the first rule (enabled=true) and click to disable
    const switches = screen.getAllByRole("switch")
    await userEvent.click(switches[0])
    expect(onChange).toHaveBeenCalledOnce()
    const updatedRules: AlertRule[] = onChange.mock.calls[0][0]
    expect(updatedRules[0].enabled).toBe(false)
  })

  it("calls onChange when rule is deleted", async () => {
    const onChange = vi.fn()
    render(<AlertRules value={sampleRules} onChange={onChange} />)
    const deleteBtn = screen.getAllByRole("button", { name: /delete rule/i })[0]
    await userEvent.click(deleteBtn)
    expect(onChange).toHaveBeenCalledOnce()
    const updatedRules: AlertRule[] = onChange.mock.calls[0][0]
    expect(updatedRules).toHaveLength(1)
  })

  it("hides edit and delete buttons in readOnly mode", () => {
    render(<AlertRules value={sampleRules} onChange={vi.fn()} readOnly />)
    expect(screen.queryAllByRole("button", { name: /edit rule/i })).toHaveLength(0)
    expect(screen.queryAllByRole("button", { name: /delete rule/i })).toHaveLength(0)
  })

  it("hides add rule button in readOnly mode", () => {
    render(<AlertRules value={sampleRules} onChange={vi.fn()} readOnly />)
    expect(screen.queryByRole("button", { name: /add rule/i })).not.toBeInTheDocument()
  })

  it("shows channel icons in rule cards", () => {
    render(<AlertRules value={sampleRules} onChange={vi.fn()} />)
    // Channel icon containers have aria-label describing the channels
    const channelContainers = document.querySelectorAll("[aria-label*='Channels:']")
    expect(channelContainers.length).toBeGreaterThan(0)
  })

  it("displays cooldown for each rule", () => {
    render(<AlertRules value={sampleRules} onChange={vi.fn()} />)
    const twoHour = screen.getAllByText(/every 2 hours/i)
    expect(twoHour.length).toBeGreaterThan(0)
    const thirtyMin = screen.getAllByText(/every 30 minutes/i)
    expect(thirtyMin.length).toBeGreaterThan(0)
  })

  it("works as uncontrolled with defaultValue", async () => {
    render(<AlertRules defaultValue={sampleRules} />)
    expect(screen.getByText("Product scraper health")).toBeInTheDocument()
    // Delete first rule
    const deleteBtns = screen.getAllByRole("button", { name: /delete rule/i })
    await userEvent.click(deleteBtns[0])
    expect(screen.queryByText("Product scraper health")).not.toBeInTheDocument()
    expect(screen.getByText("Run failure")).toBeInTheDocument()
  })

  it("adds a new rule via the editor when form is valid", async () => {
    const onChange = vi.fn()
    render(
      <AlertRules
        value={[]}
        onChange={onChange}
        channels={["slack"]}
      />,
    )

    // Open editor — empty state has two "Add rule" buttons, pick the first
    const addBtns = screen.getAllByRole("button", { name: /add rule/i })
    await userEvent.click(addBtns[0])

    // Fill name
    const nameInput = screen.getByRole("textbox", { name: /name/i })
    await userEvent.clear(nameInput)
    await userEvent.type(nameInput, "New test rule")

    // Add slack channel
    await userEvent.click(screen.getByRole("button", { name: /slack/i }))

    // Fill channel target
    const channelInput = screen.getByRole("textbox", { name: /slack destination/i })
    await userEvent.clear(channelInput)
    await userEvent.type(channelInput, "#my-channel")

    // Save
    await userEvent.click(screen.getByRole("button", { name: /save rule/i }))

    expect(onChange).toHaveBeenCalledOnce()
    const rules: AlertRule[] = onChange.mock.calls[0][0]
    expect(rules).toHaveLength(1)
    expect(rules[0].name).toBe("New test rule")
    expect(rules[0].channels[0].target).toBe("#my-channel")
  })

  it("shows validation error when name is empty on save", async () => {
    render(<AlertRules value={[]} onChange={vi.fn()} channels={["slack"]} />)
    const addBtns = screen.getAllByRole("button", { name: /add rule/i })
    await userEvent.click(addBtns[0])
    await userEvent.click(screen.getByRole("button", { name: /save rule/i }))
    expect(await screen.findByText(/name is required/i)).toBeInTheDocument()
  })

  it("shows validation error when no channels are configured", async () => {
    render(<AlertRules value={[]} onChange={vi.fn()} channels={["slack"]} />)
    const addBtns = screen.getAllByRole("button", { name: /add rule/i })
    await userEvent.click(addBtns[0])

    // Fill name but no channels
    await userEvent.type(screen.getByRole("textbox", { name: /name/i }), "My rule")
    await userEvent.click(screen.getByRole("button", { name: /save rule/i }))

    expect(await screen.findByText(/add at least one channel/i)).toBeInTheDocument()
  })

  it("calls onTest when Send test button is clicked in editor", async () => {
    const onTest = vi.fn()
    render(
      <AlertRules
        value={sampleRules}
        onChange={vi.fn()}
        onTest={onTest}
      />,
    )
    // Open editor for first rule
    const editBtn = screen.getAllByRole("button", { name: /edit rule/i })[0]
    await userEvent.click(editBtn)
    await userEvent.click(screen.getByRole("button", { name: /send test/i }))
    expect(onTest).toHaveBeenCalledOnce()
  })
})

describe("AlertRulesSkeleton", () => {
  it("renders with aria-busy", () => {
    render(<AlertRulesSkeleton />)
    const el = document.querySelector("[aria-busy='true']")
    expect(el).not.toBeNull()
  })

  it("renders three skeleton cards", () => {
    const { container } = render(<AlertRulesSkeleton />)
    const cards = container.querySelectorAll(".rounded-lg.border")
    expect(cards.length).toBe(3)
  })
})
