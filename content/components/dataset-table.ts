import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "dataset-table",
  name: "Dataset Table",
  description: "Sort, filter and export scraped rows to CSV, JSON, JSONL or Excel.",
  category: "tables",
  status: "live",
  wave: 1,
  files: ["registry/datacn/ui/dataset-table.tsx", "registry/datacn/ui/export-menu.tsx"],
  dependencies: ["@tanstack/react-virtual", "papaparse", "xlsx", "@phosphor-icons/react"],
  registryDependencies: ["table", "button", "dropdown-menu", "input", "checkbox"],
  usage: `import { DatasetTable } from "@/components/ui/dataset-table"

export function ProductsTable({ rows }: { rows: Record<string, unknown>[] }) {
  return <DatasetTable data={rows} exportable sortable pagination={{ pageSize: 25 }} />
}`,
  props: [
    { name: "data", type: "Record<string, unknown>[]", required: true, description: "Array of row objects to display." },
    { name: "columns", type: "ColumnDef[]", description: "Optional column config. Auto-inferred from data keys if omitted." },
    { name: "sortable", type: "boolean", default: "true", description: "Enable column header sorting." },
    { name: "filterable", type: "boolean", default: "false", description: "Show per-column text filter inputs." },
    { name: "pagination", type: "boolean | { pageSize: number }", default: "true", description: "Paginate rows. Pass false to disable, or an object to set page size." },
    { name: "selectable", type: "boolean", default: "false", description: "Show row selection checkboxes." },
    { name: "exportable", type: "boolean", default: "true", description: "Show the ExportMenu." },
    { name: "maxHeight", type: "string | number", default: '"480px"', description: "Max height of the scroll area." },
    { name: "virtualize", type: "boolean | number", default: "500", description: "Virtualize rows above this threshold (only applies when pagination is false)." },
    { name: "onRowClick", type: "(row, index) => void", description: "Called when a row is clicked." },
    { name: "onSelectionChange", type: "(selected) => void", description: "Called when the selection changes." },
    { name: "emptyMessage", type: "string", default: '"No data"', description: "Message shown when data is empty." },
    { name: "exportFilename", type: "string", default: '"export"', description: "Base filename for exported files." },
    { name: "exportFormats", type: "ExportFormat[]", description: "Extra export formats passed through to ExportMenu." },
    { name: "includePdf", type: "boolean", default: "false", description: "Show a built-in PDF (print) option in the export menu." },
    { name: "filterBar", type: "boolean", default: "false", description: "Show a persistent filter bar with Add filter, chips, and Clear all." },
    { name: "filters", type: "FilterRule[]", description: "Controlled filter rules. When supplied the component is controlled; omit to use internal state." },
    { name: "defaultFilters", type: "FilterRule[]", description: "Initial filter rules for uncontrolled use." },
    { name: "onFiltersChange", type: "(rules: FilterRule[]) => void", description: "Called whenever the active filter rules change." },
    { name: "getRowKey", type: "(row, index) => string", description: "Returns a stable string key for each row. Used for selection. Defaults to String(index)." },
    { name: "loading", type: "boolean", default: "false", description: "Show a loading skeleton that mirrors the table layout including toolbar, header, and rows." },
    { name: "className", type: "string", description: "Extra classes for the root element." },
  ],
  accessibility: [
    "Uses semantic <table>, <thead>, <tbody>, <th scope=\"col\"> markup.",
    "Sortable column headers announce sort direction via aria-sort.",
    "Row count is announced via aria-live when filters change.",
    "Checkboxes carry aria-label for screen readers.",
    "Pagination buttons are labeled.",
  ],
  whenToUse: [
    "You got rows back from a scraper and need to browse, sort by a column, and download the ones that match a filter.",
    "Adding sort, filter and export to a data view without hitting a server.",
    "Any flat array of objects: search results, product lists, run output.",
  ],
  whenNotToUse: [
    "Data that's deeply nested and won't flatten cleanly. Use JSON Viewer instead.",
    "Comparing two versions of the same dataset. Use Dataset Diff instead.",
    "Schemas where most cells are empty. The table still renders all columns.",
  ],
  related: ["export-menu", "runs-table", "json-viewer"],
  tool: "json-to-csv",
}
