import { describe, expect, it, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { ExportMenu, ExportMenuSkeleton } from "@/registry/datacn/ui/export-menu"
import type { ExportFormat } from "@/registry/datacn/ui/export-menu"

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

// ─── Upgrade C: PDF option ────────────────────────────────────────────────────

describe("ExportMenu PDF option", () => {
  it("PDF option does not appear in the DOM by default", () => {
    render(<ExportMenu data={rows} />)
    expect(screen.queryByText("PDF (print)")).not.toBeInTheDocument()
  })

  it("trigger button renders when includePdf=true", () => {
    render(<ExportMenu data={rows} includePdf />)
    expect(screen.getByRole("button", { name: /export data/i })).toBeInTheDocument()
  })

  it("accepts onExtraExport prop without error", () => {
    const onExtraExport = vi.fn()
    render(<ExportMenu data={rows} includePdf onExtraExport={onExtraExport} />)
    expect(screen.getByRole("button", { name: /export data/i })).toBeInTheDocument()
  })

  it("does not render when data is empty even with includePdf=true", () => {
    const { container } = render(<ExportMenu data={[]} includePdf />)
    expect(container.firstChild).toBeNull()
  })
})

// ─── Upgrade C: extraFormats extension point ──────────────────────────────────

describe("ExportMenu extraFormats", () => {
  it("trigger renders when extraFormats is supplied", () => {
    const extra: ExportFormat[] = [
      { id: "custom", label: "Custom Format", run: vi.fn() },
    ]
    render(<ExportMenu data={rows} extraFormats={extra} />)
    expect(screen.getByRole("button", { name: /export data/i })).toBeInTheDocument()
  })

  it("extraFormats and built-in formats coexist without error", () => {
    const extra: ExportFormat[] = [
      { id: "custom", label: "Custom Format", hint: "My format", run: vi.fn() },
    ]
    render(<ExportMenu data={rows} formats={["csv", "json"]} extraFormats={extra} />)
    expect(screen.getByRole("button", { name: /export data/i })).toBeInTheDocument()
  })

  it("accepts onExtraExport callback alongside onExport", () => {
    // Verifies the two callbacks can coexist without TypeScript or runtime error
    const onExport = vi.fn()
    const onExtraExport = vi.fn()
    const extra: ExportFormat[] = [
      { id: "custom", label: "Custom Format", run: vi.fn() },
    ]
    render(
      <ExportMenu
        data={rows}
        formats={["json"]}
        extraFormats={extra}
        onExport={onExport}
        onExtraExport={onExtraExport}
      />
    )
    expect(screen.getByRole("button", { name: /export data/i })).toBeInTheDocument()
  })
})

describe("ExportMenu loading", () => {
  it("renders skeleton when loading=true", () => {
    const { container } = render(<ExportMenu data={rows} loading />)
    expect(container.querySelector("[data-slot='export-menu-skeleton']")).not.toBeNull()
    expect(container.querySelector("[role='status']")).not.toBeNull()
    expect(screen.queryByRole("button", { name: /export data/i })).toBeNull()
  })

  it("renders content when loading is not set", () => {
    render(<ExportMenu data={rows} />)
    expect(screen.getByRole("button", { name: /export data/i })).toBeInTheDocument()
  })
})

describe("ExportMenuSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    const { container } = render(<ExportMenuSkeleton />)
    const el = container.querySelector("[role='status']")
    expect(el).not.toBeNull()
    expect(el?.getAttribute("aria-busy")).toBe("true")
  })
})
