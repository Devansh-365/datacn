import { describe, expect, it, vi } from "vitest"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { UrlListInput, UrlListInputSkeleton } from "@/registry/datacn/ui/url-list-input"

describe("UrlListInput", () => {
  it("renders an empty textarea with placeholder", () => {
    render(<UrlListInput />)
    expect(screen.getByRole("textbox", { name: /url list/i })).toBeInTheDocument()
  })

  it("initializes from value prop", () => {
    render(<UrlListInput value={["https://a.com", "https://b.com"]} />)
    const chips = screen.getByLabelText(/accepted url/i)
    expect(within(chips).getAllByRole("listitem").length).toBe(2)
  })

  it("parses newline-separated URLs and shows chips", async () => {
    render(<UrlListInput />)
    await userEvent.type(
      screen.getByRole("textbox"),
      "https://example.com{Enter}https://test.com",
    )
    const chips = screen.getByLabelText(/accepted url/i)
    expect(within(chips).getAllByRole("listitem").length).toBe(2)
  })

  it("calls onChange with valid URLs on input", async () => {
    const onChange = vi.fn()
    render(<UrlListInput onChange={onChange} />)
    await userEvent.type(screen.getByRole("textbox"), "https://example.com")
    expect(onChange).toHaveBeenCalledWith(["https://example.com"])
  })

  it("removes duplicates and shows the duplicate count", async () => {
    render(<UrlListInput />)
    await userEvent.type(
      screen.getByRole("textbox"),
      "https://a.com{Enter}https://a.com",
    )
    // Both the status summary and the warning mention the duplicate; check at least one is present
    expect(screen.getAllByText(/1 duplicate/i).length).toBeGreaterThan(0)
    // Only one chip should appear
    const chips = screen.getByLabelText(/accepted url/i)
    expect(within(chips).getAllByRole("listitem").length).toBe(1)
  })

  it("flags invalid lines and shows the invalid count", async () => {
    render(<UrlListInput />)
    await userEvent.type(screen.getByRole("textbox"), "not-a-url")
    expect(screen.getByText(/1 line/i)).toBeInTheDocument()
  })

  it("removes a URL chip on click", async () => {
    render(<UrlListInput value={["https://a.com", "https://b.com"]} />)
    const removeBtn = screen.getByRole("button", { name: /remove https:\/\/a\.com/i })
    await userEvent.click(removeBtn)
    const chips = screen.getByLabelText(/accepted url/i)
    expect(within(chips).getAllByRole("listitem").length).toBe(1)
  })

  it("respects maxUrls limit and shows a warning", async () => {
    render(<UrlListInput maxUrls={2} />)
    await userEvent.type(
      screen.getByRole("textbox"),
      "https://a.com{Enter}https://b.com{Enter}https://c.com",
    )
    expect(screen.getByRole("alert")).toBeInTheDocument()
    // Only 2 chips shown
    const chips = screen.getByLabelText(/accepted url/i)
    expect(within(chips).getAllByRole("listitem").length).toBe(2)
  })

  it("calls onChange with at most maxUrls URLs", async () => {
    const onChange = vi.fn()
    render(<UrlListInput maxUrls={1} onChange={onChange} />)
    await userEvent.type(
      screen.getByRole("textbox"),
      "https://a.com{Enter}https://b.com",
    )
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1]
    expect(lastCall[0].length).toBeLessThanOrEqual(1)
  })

  it("accepts comma-separated URLs", async () => {
    const onChange = vi.fn()
    render(<UrlListInput onChange={onChange} />)
    await userEvent.type(screen.getByRole("textbox"), "https://a.com,https://b.com")
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1]
    expect(lastCall[0]).toEqual(expect.arrayContaining(["https://a.com", "https://b.com"]))
  })

  it("skips validation when validate=false", async () => {
    const onChange = vi.fn()
    render(<UrlListInput validate={false} onChange={onChange} />)
    await userEvent.type(screen.getByRole("textbox"), "not-a-url")
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1]
    expect(lastCall[0]).toContain("not-a-url")
  })

  it("renders skeleton when loading=true", () => {
    const { container } = render(<UrlListInput loading />)
    expect(container.querySelector("[data-slot='url-list-input-skeleton']")).not.toBeNull()
    expect(container.querySelector("[role='status']")).not.toBeNull()
    expect(screen.queryByRole("textbox", { name: /url list/i })).toBeNull()
  })

  it("renders content when loading is not set", () => {
    render(<UrlListInput />)
    expect(screen.getByRole("textbox", { name: /url list/i })).toBeInTheDocument()
  })
})

describe("UrlListInputSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    const { container } = render(<UrlListInputSkeleton />)
    const el = container.querySelector("[role='status']")
    expect(el).not.toBeNull()
    expect(el?.getAttribute("aria-busy")).toBe("true")
  })
})
