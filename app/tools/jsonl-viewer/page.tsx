import type { Metadata } from "next"
import { ToolShell } from "@/components/site/tool-shell"
import { JsonlViewerTool } from "./jsonl-viewer-tool"

export const metadata: Metadata = {
  title: "JSONL Viewer: Browse JSON Lines Files Online",
  description: "Free online JSONL viewer. Paste or upload a JSON Lines file, see any parse errors with line numbers, and browse the valid rows as a sortable table. Runs in your browser.",
  alternates: { canonical: "/tools/jsonl-viewer" },
}

export default function Page() {
  return (
    <ToolShell
      slug="jsonl-viewer"
      steps={[
        "Paste JSONL text into the editor, drop a .jsonl file on it, or load the sample dataset.",
        "Lines that fail to parse are reported with their line number. The rest appear in the table.",
        "Click a column header to sort, or use the search box to filter rows.",
        "Export the valid rows as JSON, CSV or XLSX.",
      ]}
      faqs={[
        { q: "What is JSONL?", a: "JSON Lines (also called JSONL or NDJSON) is a format where each line of a file is a separate JSON object. It is common for streaming APIs, log files and scraper output." },
        { q: "What happens to lines that fail to parse?", a: "They are reported with their line number in an error panel above the table. All valid lines still appear in the table." },
        { q: "Is my data sent to a server?", a: "No. Parsing happens entirely in your browser tab. Nothing is uploaded." },
        { q: "Can I use this viewer in my own app?", a: "Yes. It is built on the datacn Dataset Table component. Install with npx shadcn@latest add @datacn/dataset-table." },
      ]}
    >
      <JsonlViewerTool />
    </ToolShell>
  )
}
