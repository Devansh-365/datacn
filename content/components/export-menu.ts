import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "export-menu",
  name: "Export Menu",
  description: "One menu that downloads any rows as CSV, JSON, JSONL or Excel.",
  category: "tables",
  status: "live",
  wave: 1,
  files: ["registry/datacn/ui/export-menu.tsx"],
  dependencies: ["papaparse", "xlsx", "@phosphor-icons/react"],
  registryDependencies: ["button", "dropdown-menu", "skeleton"],
  usage: `import { ExportMenu } from "@/components/ui/export-menu"

export function MyTable({ rows }: { rows: Record<string, unknown>[] }) {
  return (
    <div>
      <ExportMenu data={rows} filename="products" />
    </div>
  )
}`,
  props: [
    { name: "data", type: "Record<string, unknown>[]", required: true, description: "Rows to export." },
    { name: "filename", type: "string", default: '"export"', description: "Base filename without extension." },
    { name: "formats", type: '("csv" | "json" | "jsonl" | "xlsx")[]', description: "Formats to show. Default: all four." },
    { name: "onExport", type: "(format, rowCount) => void", description: "Called after a download, for example to show a toast." },
    { name: "includePdf", type: "boolean", default: "false", description: "Show a built-in PDF (print) option that renders the table in a hidden iframe and calls window.print(). Zero deps. Safari note: repeated headers require a print stylesheet on the host page." },
    { name: "extraFormats", type: "ExportFormat[]", description: "Additional custom export formats. Each item has { id, label, hint?, icon?, run(rows, filename) }." },
    { name: "onExtraExport", type: "(id: string) => void", description: "Called after an extra format or PDF export runs, with the format id." },
    { name: "loading", type: "boolean", default: "false", description: "Show a skeleton button placeholder while data is loading." },
    { name: "className", type: "string", description: "Extra classes for the trigger button." },
  ],
  accessibility: [
    "Trigger button carries aria-label=\"Export data\".",
    "Dropdown uses DropdownMenu which inherits Base UI menu accessibility.",
  ],
  whenToUse: [
    "Adding a download button to any table that isn't already DatasetTable.",
    "You want export as a standalone control: a toolbar button, a sidebar action, anywhere outside a table.",
  ],
  whenNotToUse: [
    "DatasetTable already includes it. Don't add ExportMenu separately.",
  ],
  related: ["dataset-table"],
}
