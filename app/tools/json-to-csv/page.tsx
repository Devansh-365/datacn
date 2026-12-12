import type { Metadata } from "next"
import { ToolShell } from "@/components/site/tool-shell"
import { JsonToCsvTool } from "./json-to-csv-tool"

export const metadata: Metadata = {
  title: "JSON to CSV Converter Online",
  description: "Free online JSON to CSV converter. Paste a JSON array, preview it as a sortable table and export CSV or XLSX. Flatten nested objects to dot.path columns. Runs in your browser.",
  alternates: { canonical: "/tools/json-to-csv" },
}

export default function Page() {
  return (
    <ToolShell
      slug="json-to-csv"
      steps={[
        "Paste a JSON array into the editor, drop a .json file, or load the sample dataset.",
        "The table preview appears on the right. Click a column header to sort.",
        "Toggle Flatten nested to expand nested objects into dot.path columns such as address.city.",
        "Click Export and choose CSV or XLSX to download the file.",
      ]}
      faqs={[
        { q: "What JSON shapes does this accept?", a: "An array of objects is the primary format. If you paste an object that contains one array, the converter picks the first array it finds. Primitives and deeply nested trees are not supported." },
        { q: "What does flatten nested do?", a: "It expands objects inside each row into separate columns using dot notation. For example, { address: { city: 'Oslo' } } becomes a column named address.city with value Oslo." },
        { q: "Is my data uploaded to a server?", a: "No. All parsing and conversion happens inside your browser tab. Nothing is sent to any server." },
        { q: "Can I install this converter in my own app?", a: "Yes. It is built on the datacn Dataset Table and Export Menu components. Install with npx shadcn@latest add @datacn/dataset-table." },
      ]}
    >
      <JsonToCsvTool />
    </ToolShell>
  )
}
