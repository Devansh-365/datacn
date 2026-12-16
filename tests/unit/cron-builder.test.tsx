import { describe, expect, it, vi } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { CronBuilder, CronBuilderSkeleton } from "@/registry/datacn/ui/cron-builder"

describe("CronBuilder", () => {
  it("renders with default expression", () => {
    render(<CronBuilder />)
    expect(screen.getByDisplayValue("* * * * *")).toBeInTheDocument()
  })

  it("parses '0 9 * * 1-5' and shows a human-readable description", async () => {
    render(<CronBuilder value="0 9 * * 1-5" />)
    await waitFor(() => {
      // The aria-live description region should contain the human-readable text
      const liveRegion = document.getElementById("cron-human")
      expect(liveRegion?.textContent).toMatch(/9:00 AM|weekday|Monday/i)
    })
  })

  it("shows the next 5 scheduled runs", () => {
    render(<CronBuilder value="0 9 * * 1-5" showNextRuns={5} />)
    const items = screen.getAllByRole("listitem")
    expect(items.length).toBeGreaterThanOrEqual(5)
  })

  it("hides next runs when showNextRuns is false", () => {
    render(<CronBuilder value="0 9 * * 1-5" showNextRuns={false} />)
    expect(screen.queryByText(/next \d+ run/i)).not.toBeInTheDocument()
  })

  it("shows an error for an invalid expression", async () => {
    render(<CronBuilder value="99 99 99 99 99" />)
    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument()
    })
  })

  it("calls onChange when a preset is clicked", async () => {
    const onChange = vi.fn()
    // Start with a non-default expression so clicking a preset actually changes it
    render(<CronBuilder value="0 9 * * 1-5" onChange={onChange} />)
    await userEvent.click(screen.getByRole("button", { name: /every hour/i }))
    expect(onChange).toHaveBeenCalledWith("0 * * * *")
  })

  it("applies a preset and updates the raw expression input", async () => {
    render(<CronBuilder />)
    await userEvent.click(screen.getByRole("button", { name: /every hour/i }))
    await waitFor(() => {
      expect(screen.getByDisplayValue("0 * * * *")).toBeInTheDocument()
    })
  })

  it("typing into the raw input updates the expression", async () => {
    const onChange = vi.fn()
    render(<CronBuilder onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: /^cron expression$/i })
    await userEvent.clear(input)
    await userEvent.type(input, "0 0 * * *")
    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith("0 0 * * *")
    })
  })

  it("mode buttons update the expression token", async () => {
    render(<CronBuilder value="* * * * *" />)
    // Click the Minute token (aria-label = "Minute: *") to open its field editor
    await userEvent.click(screen.getByRole("button", { name: /^minute:/i }))
    // The "At" mode button should now be visible in the editor
    const atBtns = screen.getAllByRole("button").filter(
      (b) => b.textContent?.trim() === "At",
    )
    expect(atBtns.length).toBeGreaterThan(0)
    await userEvent.click(atBtns[0])
    // After switching to "At" mode, an additional text input should appear
    const textboxes = screen.queryAllByRole("textbox")
    // raw expression input + at least one field value input
    expect(textboxes.length).toBeGreaterThan(1)
  })

  it("accepts custom presets", () => {
    const presets = [{ label: "My schedule", cron: "30 6 * * *" }]
    render(<CronBuilder presets={presets} />)
    expect(screen.getByRole("button", { name: /my schedule/i })).toBeInTheDocument()
  })

  it("renders skeleton when loading=true", () => {
    const { container } = render(<CronBuilder loading />)
    expect(container.querySelector("[data-slot='cron-builder-skeleton']")).not.toBeNull()
    expect(container.querySelector("[role='status']")).not.toBeNull()
    expect(screen.queryByRole("textbox", { name: /cron expression/i })).toBeNull()
  })

  it("renders content when loading is not set", () => {
    render(<CronBuilder />)
    expect(screen.getByDisplayValue("* * * * *")).toBeInTheDocument()
  })
})

describe("CronBuilderSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    const { container } = render(<CronBuilderSkeleton />)
    const el = container.querySelector("[role='status']")
    expect(el).not.toBeNull()
    expect(el?.getAttribute("aria-busy")).toBe("true")
  })
})
