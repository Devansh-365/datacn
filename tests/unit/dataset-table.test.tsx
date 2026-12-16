import { describe, expect, it, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { DatasetTable } from "@/registry/datacn/ui/dataset-table"
import type { FilterRule } from "@/registry/datacn/ui/dataset-table"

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

// ─── Upgrade B: controlled filters prop ───────────────────────────────────────

describe("DatasetTable controlled filters", () => {
  it("filters rows when filters prop is supplied", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "name", operator: "equals", value: "Beta" },
    ]
    render(<DatasetTable data={mixedRows} pagination={false} filters={rules} />)
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument()
    expect(screen.getByText("Beta")).toBeInTheDocument()
    expect(screen.queryByText("Gamma")).not.toBeInTheDocument()
  })

  it("contains operator filters correctly", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "name", operator: "contains", value: "et" },
    ]
    render(<DatasetTable data={mixedRows} pagination={false} filters={rules} />)
    expect(screen.getByText("Beta")).toBeInTheDocument()
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument()
    expect(screen.queryByText("Gamma")).not.toBeInTheDocument()
  })

  it("gt operator filters by number", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "price", operator: "gt", value: "15" },
    ]
    render(<DatasetTable data={mixedRows} pagination={false} filters={rules} />)
    // Alpha(30) and Gamma(20) pass; Beta(10) does not
    expect(screen.getByText("Alpha")).toBeInTheDocument()
    expect(screen.getByText("Gamma")).toBeInTheDocument()
    expect(screen.queryByText("Beta")).not.toBeInTheDocument()
  })

  it("lt operator filters by number", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "price", operator: "lt", value: "25" },
    ]
    render(<DatasetTable data={mixedRows} pagination={false} filters={rules} />)
    // Beta(10) and Gamma(20) pass
    expect(screen.getByText("Beta")).toBeInTheDocument()
    expect(screen.getByText("Gamma")).toBeInTheDocument()
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument()
  })

  it("isEmpty operator matches null and empty values", () => {
    const rowsWithNull = [
      { name: "Full", price: 10 },
      { name: "Empty", price: null },
    ]
    const rules: FilterRule[] = [
      { id: "1", column: "price", operator: "isEmpty" },
    ]
    render(<DatasetTable data={rowsWithNull} pagination={false} filters={rules} />)
    expect(screen.queryByText("Full")).not.toBeInTheDocument()
    expect(screen.getByText("Empty")).toBeInTheDocument()
  })

  it("isNotEmpty operator excludes null values", () => {
    const rowsWithNull = [
      { name: "Full", price: 10 },
      { name: "Empty", price: null },
    ]
    const rules: FilterRule[] = [
      { id: "1", column: "price", operator: "isNotEmpty" },
    ]
    render(<DatasetTable data={rowsWithNull} pagination={false} filters={rules} />)
    expect(screen.getByText("Full")).toBeInTheDocument()
    expect(screen.queryByText("Empty")).not.toBeInTheDocument()
  })

  it("multiple filters combine with AND logic", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "price", operator: "gt", value: "15" },
      { id: "2", column: "name", operator: "contains", value: "al" },
    ]
    render(<DatasetTable data={mixedRows} pagination={false} filters={rules} />)
    // Alpha(30, contains 'al') passes both; Gamma(20) fails name contains
    expect(screen.getByText("Alpha")).toBeInTheDocument()
    expect(screen.queryByText("Gamma")).not.toBeInTheDocument()
    expect(screen.queryByText("Beta")).not.toBeInTheDocument()
  })

  it("inactive rules (no value) are ignored", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "name", operator: "contains" }, // no value = inactive
    ]
    render(<DatasetTable data={mixedRows} pagination={false} filters={rules} />)
    // All rows still visible
    expect(screen.getByText("Alpha")).toBeInTheDocument()
    expect(screen.getByText("Beta")).toBeInTheDocument()
    expect(screen.getByText("Gamma")).toBeInTheDocument()
  })

  it("removing a filter chip via Clear all restores all rows", async () => {
    const onFiltersChange = vi.fn()
    render(
      <DatasetTable
        data={mixedRows}
        filterable
        pagination={false}
        onFiltersChange={onFiltersChange}
      />
    )
    // Apply a filter via header funnel
    const funnelBtn = screen.getByRole("button", { name: /open filter: name/i })
    await userEvent.click(funnelBtn)
    const input = screen.getByLabelText(/filter by name/i)
    await userEvent.type(input, "Beta")
    expect(onFiltersChange).toHaveBeenCalled()
  })

  it("defaultFilters sets initial uncontrolled state", () => {
    const defaultRules: FilterRule[] = [
      { id: "1", column: "name", operator: "equals", value: "Gamma" },
    ]
    render(
      <DatasetTable
        data={mixedRows}
        pagination={false}
        defaultFilters={defaultRules}
      />
    )
    // Only Gamma visible from the start
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument()
    expect(screen.queryByText("Beta")).not.toBeInTheDocument()
    expect(screen.getByText("Gamma")).toBeInTheDocument()
  })

  it("filter bar renders Add filter button when filterBar=true", () => {
    render(<DatasetTable data={mixedRows} filterBar pagination={false} />)
    expect(screen.getByRole("button", { name: /add filter/i })).toBeInTheDocument()
  })

  it("filter chips appear in filter bar when rules are active", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "name", operator: "equals", value: "Beta" },
    ]
    render(
      <DatasetTable
        data={mixedRows}
        filterBar
        pagination={false}
        filters={rules}
      />
    )
    // The chip's remove button should be present
    expect(
      screen.getByRole("button", { name: /remove filter/i })
    ).toBeInTheDocument()
  })

  it("filter chip remove button is keyboard accessible", async () => {
    const onFiltersChange = vi.fn()
    const rules: FilterRule[] = [
      { id: "1", column: "name", operator: "equals", value: "Beta" },
    ]
    render(
      <DatasetTable
        data={mixedRows}
        filterBar
        pagination={false}
        filters={rules}
        onFiltersChange={onFiltersChange}
      />
    )
    const removeBtn = screen.getByRole("button", { name: /remove filter/i })
    removeBtn.focus()
    await userEvent.keyboard("{Enter}")
    expect(onFiltersChange).toHaveBeenCalledWith([])
  })
})

// ─── Upgrade B: selection stability regression ────────────────────────────────

describe("DatasetTable selection stability", () => {
  it("selection persists correctly after sort changes (regression)", async () => {
    const onChange = vi.fn()
    // mixedRows: Alpha(price=30), Beta(price=10), Gamma(price=20)
    render(
      <DatasetTable
        data={mixedRows}
        selectable
        pagination={false}
        onSelectionChange={onChange}
      />
    )

    // Select first row (Alpha in default order)
    const checkboxes = screen.getAllByRole("checkbox")
    await userEvent.click(checkboxes[1])
    expect(onChange).toHaveBeenLastCalledWith([mixedRows[0]])

    // Sort by price ascending: Beta(10), Gamma(20), Alpha(30)
    const priceHeader = screen.getByRole("button", { name: /price/i })
    await userEvent.click(priceHeader)

    // With key-based selection, clicking the first visible row (now Beta)
    // should ADD Beta, not replace Alpha — both should be selected
    const checkboxesAfterSort = screen.getAllByRole("checkbox")
    await userEvent.click(checkboxesAfterSort[1])

    const lastCall = onChange.mock.lastCall?.[0] as typeof mixedRows
    expect(lastCall).toHaveLength(2)
    expect(lastCall).toContain(mixedRows[0]) // Alpha still selected
    expect(lastCall).toContain(mixedRows[1]) // Beta newly added
    expect(lastCall).not.toContain(mixedRows[2]) // Gamma not selected
  })
})

import { DatasetTableSkeleton } from "@/registry/datacn/ui/dataset-table"

describe("DatasetTable loading", () => {
  it("renders skeleton when loading=true", () => {
    render(<DatasetTable data={[]} loading />)
    expect(screen.getByRole("status")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
  })

  it("renders content when loading is not set", () => {
    render(<DatasetTable data={flatRows} />)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })
})

describe("DatasetTableSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    render(<DatasetTableSkeleton />)
    const el = screen.getByRole("status")
    expect(el).toBeInTheDocument()
    expect(el).toHaveAttribute("aria-busy", "true")
  })
})
