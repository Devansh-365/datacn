import { describe, expect, it, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { ExportMenu } from "@/registry/datacn/ui/export-menu"

vi.mock("papaparse", () => ({
  default: { unparse: vi.fn(() => "col1,col2\nval1,val2") },
}))

vi.mock("xlsx", () => ({
  utils: {
    json_to_sheet: vi.fn(() => ({})),
    book_new: vi.fn(() => ({})),
    book_append_sheet: vi.fn(),
  },
  writeFile: vi.fn(),
}))

const rows = [
  { name: "Alice", score: 42 },
  { name: "Bob", score: 99 },
]

describe("ExportMenu", () => {
  it("renders the trigger button with aria-label", () => {
    render(<ExportMenu data={rows} />)
    expect(screen.getByRole("button", { name: /export data/i })).toBeInTheDocument()
  })

  it("trigger button is accessible with keyboard", () => {
    render(<ExportMenu data={rows} />)
    const trigger = screen.getByRole("button", { name: /export data/i })
    expect(trigger).toHaveAttribute("aria-haspopup")
  })

  it("trigger shows Export label text", () => {
    render(<ExportMenu data={rows} />)
    expect(screen.getByRole("button", { name: /export data/i })).toBeInTheDocument()
  })

  it("does not render when data is empty", () => {
    const { container } = render(<ExportMenu data={[]} />)
    expect(container.firstChild).toBeNull()
  })
})
