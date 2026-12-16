import { describe, expect, it } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { SourceVsExtracted } from "@/registry/datacn/ui/source-vs-extracted"
import type { ExtractedField } from "@/registry/datacn/ui/source-vs-extracted"

const SCREENSHOT = "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'100'%20height%3D'100'%2F%3E"

const FIELDS: ExtractedField[] = [
  { key: "title", value: "Mesh Office Chair", box: { x: 10, y: 5, width: 50, height: 10 } },
  { key: "price", value: 299, box: { x: 10, y: 20, width: 20, height: 8 } },
  { key: "inStock", value: false, box: { x: 10, y: 32, width: 20, height: 7 } },
  { key: "brand", value: "Lumen" },
]

describe("SourceVsExtracted", () => {
  it("renders all field keys in the right panel", () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} />)
    expect(screen.getByText("title")).toBeInTheDocument()
    expect(screen.getByText("price")).toBeInTheDocument()
    expect(screen.getByText("inStock")).toBeInTheDocument()
    expect(screen.getByText("brand")).toBeInTheDocument()
  })

  it("renders the screenshot image", () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} screenshotAlt="Test screenshot" />)
    const img = screen.getByRole("img", { name: "Test screenshot" })
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute("src", SCREENSHOT)
  })

  it("renders string values with their text", () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} />)
    expect(screen.getByText("Mesh Office Chair")).toBeInTheDocument()
    expect(screen.getByText("Lumen")).toBeInTheDocument()
  })

  it("renders number and boolean values", () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} />)
    expect(screen.getByText("299")).toBeInTheDocument()
    expect(screen.getByText("false")).toBeInTheDocument()
  })

  it("each field is keyboard-focusable", () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} />)
    const items = screen.getAllByRole("listitem")
    expect(items.length).toBe(FIELDS.length)
    for (const item of items) {
      expect(item).toHaveAttribute("tabindex", "0")
    }
  })

  it("each field has an aria-label combining key and value", () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} />)
    expect(screen.getByLabelText(/title: Mesh Office Chair/)).toBeInTheDocument()
    expect(screen.getByLabelText(/price: 299/)).toBeInTheDocument()
  })

  it("highlights the box region on mouse enter", async () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} />)
    const titleItem = screen.getByLabelText(/title: Mesh Office Chair/)
    await userEvent.hover(titleItem)
    // The box div changes from opacity-0 to opacity-100 — class applied to the highlight overlay
    // The field row gets bg-brand-soft class when active
    expect(titleItem.className).toContain("bg-brand-soft")
  })

  it("removes highlight on mouse leave", async () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} />)
    const titleItem = screen.getByLabelText(/title: Mesh Office Chair/)
    await userEvent.hover(titleItem)
    await userEvent.unhover(titleItem)
    expect(titleItem.className).not.toContain("bg-brand-soft")
  })

  it("highlights on focus and removes on blur", () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} />)
    const priceItem = screen.getByLabelText(/price: 299/)
    fireEvent.focus(priceItem)
    expect(priceItem.className).toContain("bg-brand-soft")
    fireEvent.blur(priceItem)
    expect(priceItem.className).not.toContain("bg-brand-soft")
  })

  it("does not highlight when highlightOnHover is false", async () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} highlightOnHover={false} />)
    const titleItem = screen.getByLabelText(/title: Mesh Office Chair/)
    await userEvent.hover(titleItem)
    expect(titleItem.className).not.toContain("bg-brand-soft")
  })

  it("renders fields without a box without crashing", () => {
    const noBoxFields: ExtractedField[] = [{ key: "noBox", value: "test" }]
    expect(() => render(<SourceVsExtracted screenshot={SCREENSHOT} fields={noBoxFields} />)).not.toThrow()
    expect(screen.getByText("noBox")).toBeInTheDocument()
  })

  it("uses list semantics for the fields panel", () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} />)
    expect(screen.getByRole("list", { name: "Extracted fields" })).toBeInTheDocument()
  })
})

import { SourceVsExtractedSkeleton } from "@/registry/datacn/ui/source-vs-extracted"

describe("SourceVsExtracted loading", () => {
  it("renders skeleton when loading=true", () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} loading />)
    expect(screen.getByRole("status")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
  })

  it("renders content when loading is not set", () => {
    render(<SourceVsExtracted screenshot={SCREENSHOT} fields={FIELDS} />)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })
})

describe("SourceVsExtractedSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    render(<SourceVsExtractedSkeleton />)
    const el = screen.getByRole("status")
    expect(el).toBeInTheDocument()
    expect(el).toHaveAttribute("aria-busy", "true")
  })
})
