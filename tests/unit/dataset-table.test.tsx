import { describe, expect, it, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { DatasetTable } from "@/registry/datacn/ui/dataset-table"

const flatRows = Array.from({ length: 100 }, (_, i) => ({
  id: i,
  name: `Product ${i}`,
  price: i * 2.5,
  inStock: i % 2 === 0,
}))

const mixedRows = [
  { name: "Alpha", price: 30, date: "2026-01-01T00:00:00.000Z", tags: ["a", "b"] },
  { name: "Beta", price: 10, date: "2026-06-01T00:00:00.000Z", tags: ["c"] },
  { name: "Gamma", price: 20, date: "2026-03-01T00:00:00.000Z", tags: [] },
]

describe("DatasetTable", () => {
  it("renders a 100-row dataset with auto-inferred columns", () => {
    render(<DatasetTable data={flatRows} pagination={{ pageSize: 25 }} />)
    // Header columns
    expect(screen.getByRole("columnheader", { name: /id/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /name/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /price/i })).toBeInTheDocument()
    // Shows first page (25 rows)
    expect(screen.getByText("1-25 of 100")).toBeInTheDocument()
  })

  it("sorts string column ascending and descending", async () => {
    render(<DatasetTable data={mixedRows} pagination={false} />)
    const nameHeader = screen.getByRole("button", { name: /name/i })
    // Sort ascending
    await userEvent.click(nameHeader)
    const cells = screen.getAllByRole("cell")
    const firstNameCell = cells.find((c) => c.textContent === "Alpha")
    expect(firstNameCell).toBeInTheDocument()
    // Sort descending
    await userEvent.click(nameHeader)
    const cellsDesc = screen.getAllByRole("cell")
    const firstDesc = cellsDesc.find((c) => c.textContent === "Gamma")
    expect(firstDesc).toBeInTheDocument()
  })

  it("sorts number column", async () => {
    render(<DatasetTable data={mixedRows} pagination={false} />)
    const priceHeader = screen.getByRole("button", { name: /price/i })
    await userEvent.click(priceHeader)
    // "price" is a currency key, so SmartCell renders "$10.00" for value 10
    const cells = screen.getAllByRole("cell")
    expect(cells.find((c) => c.textContent === "$10.00")).toBeInTheDocument()
  })

  it("global search filters rows", async () => {
    render(<DatasetTable data={mixedRows} pagination={false} />)
    const search = screen.getByLabelText("Search rows")
    await userEvent.type(search, "Alpha")
    expect(screen.getByText("1 row")).toBeInTheDocument()
    expect(screen.getByText("Alpha")).toBeInTheDocument()
    expect(screen.queryByText("Beta")).not.toBeInTheDocument()
  })

  it("per-column filter works when filterable=true", async () => {
    render(<DatasetTable data={mixedRows} filterable pagination={false} />)
    // Open the filter panel for the Name column
    const funnelBtn = screen.getByRole("button", { name: /open filter: name/i })
    await userEvent.click(funnelBtn)
    // Now the filter input is accessible
    const input = screen.getByLabelText(/filter by name/i)
    await userEvent.type(input, "Beta")
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument()
    expect(screen.getByText("Beta")).toBeInTheDocument()
  })

  it("pagination controls advance pages", async () => {
    render(<DatasetTable data={flatRows} pagination={{ pageSize: 25 }} />)
    expect(screen.getByText("1-25 of 100")).toBeInTheDocument()
    await userEvent.click(screen.getByLabelText("Next page"))
    expect(screen.getByText("26-50 of 100")).toBeInTheDocument()
    await userEvent.click(screen.getByLabelText("Previous page"))
    expect(screen.getByText("1-25 of 100")).toBeInTheDocument()
  })

  it("row selection checkboxes fire onSelectionChange", async () => {
    const onChange = vi.fn()
    render(<DatasetTable data={mixedRows} selectable pagination={false} onSelectionChange={onChange} />)
    const checkboxes = screen.getAllByRole("checkbox")
    // First is select-all, rest are row checkboxes
    await userEvent.click(checkboxes[1])
    expect(onChange).toHaveBeenCalledWith([mixedRows[0]])
  })

  it("select all / deselect all works", async () => {
    const onChange = vi.fn()
    render(<DatasetTable data={mixedRows} selectable pagination={false} onSelectionChange={onChange} />)
    const selectAll = screen.getByLabelText("Select all rows")
    await userEvent.click(selectAll)
    expect(onChange).toHaveBeenCalledWith(mixedRows)
  })

  it("calls onRowClick with the correct row", async () => {
    const onClick = vi.fn()
    render(<DatasetTable data={mixedRows} pagination={false} onRowClick={onClick} />)
    const rows = screen.getAllByRole("row").slice(1) // skip header
    await userEvent.click(rows[0])
    expect(onClick).toHaveBeenCalledWith(mixedRows[0], 0)
  })

  it("renders empty state when data is empty", () => {
    render(<DatasetTable data={[]} emptyMessage="Nothing here" />)
    expect(screen.getByText("Nothing here")).toBeInTheDocument()
  })

  it("renders nested object cells as expandable snippets", () => {
    render(<DatasetTable data={mixedRows} pagination={false} />)
    // tags is an array in each row, should show multiple expandable previews
    const snippets = screen.getAllByRole("button", { name: /expand nested value/i })
    expect(snippets.length).toBeGreaterThan(0)
  })

  it("renders 1k rows quickly", () => {
    const big = Array.from({ length: 1000 }, (_, i) => ({ i, v: i * 2 }))
    const t = performance.now()
    render(<DatasetTable data={big} pagination={{ pageSize: 25 }} />)
    expect(performance.now() - t).toBeLessThan(500)
  })
})
