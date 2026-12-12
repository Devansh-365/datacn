import type { Metadata } from "next"
import { ToolShell } from "@/components/site/tool-shell"
import { JsonViewerTool } from "./json-viewer-tool"

export const metadata: Metadata = {
  title: "JSON Viewer Online: Format, Search, Explore",
  description: "Free online JSON viewer. Paste or upload JSON, browse it as a collapsible tree, search keys and values, copy JSONPaths and format or minify. Runs in your browser.",
  alternates: { canonical: "/tools/json-viewer" },
}

export default function Page() {
  return (
    <ToolShell
      slug="json-viewer"
      steps={[
        "Paste JSON into the editor, drop a .json file on it, or load the sample scraper run.",
        "Browse the tree on the right. Click a key to collapse or expand it, or use the arrow keys.",
        "Search for any key or value. Matching nodes expand and highlight automatically.",
        "Hover a row to copy its JSONPath or value, then format, minify or download the result.",
      ]}
      faqs={[
        { q: "Is my JSON uploaded anywhere?", a: "No. Parsing and rendering happen in your browser tab. Share links store the data inside the URL hash, which browsers never send to a server." },
        { q: "How large a file can it open?", a: "Files of several megabytes work. The tree only renders the rows on screen once it passes 5,000 visible rows, so scrolling stays smooth." },
        { q: "What does copy path give me?", a: "A JSONPath such as $.stats.items[0].title that you can use in code, jq style queries or scraper configs." },
        { q: "Can I use this viewer in my own app?", a: "Yes. It is the datacn JSON Viewer component. Install it with npx shadcn@latest add @datacn/json-viewer." },
      ]}
    >
      <JsonViewerTool />
    </ToolShell>
  )
}
