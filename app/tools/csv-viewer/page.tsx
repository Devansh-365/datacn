import type { Metadata } from "next"
import { ToolShell } from "@/components/site/tool-shell"
import { CsvViewerTool } from "./csv-viewer-tool"

export const metadata: Metadata = {
  title: "CSV Viewer Online: View, Sort, Filter CSV Files",
  description: "Free online CSV viewer. Upload or paste a CSV file and browse it as a sortable, filterable table. Auto-detects delimiters. Runs in your browser, nothing uploaded.",
  alternates: { canonical: "/tools/csv-viewer" },
}

export default function Page() {
  return (
    <ToolShell
      slug="csv-viewer"
      steps={[
        "Paste CSV text into the editor, drop a .csv file on it, or load the sample dataset.",
        "The table appears on the right. The first row is used as column headers.",
        "Click any column header to sort. Use the search box to filter across all columns.",
        "Export the current view as CSV, JSON or XLSX.",
      ]}
      faqs={[
        { q: "Which delimiters are supported?", a: "Comma, tab, semicolon and pipe. The viewer auto-detects the delimiter using PapaParse." },
        { q: "How large a file can I open?", a: "Files with hundreds of thousands of rows work. Pagination keeps the page fast regardless of file size." },
        { q: "Is my data sent to a server?", a: "No. All parsing happens in your browser tab. Nothing is uploaded." },
        { q: "Can I use this table in my own app?", a: "Yes. It is built on the datacn Dataset Table component. Install with npx shadcn@latest add @datacn/dataset-table." },
      ]}
    >
      <CsvViewerTool />
    </ToolShell>
  )
}
