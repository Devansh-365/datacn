import type { Metadata } from "next"
import { ToolShell } from "@/components/site/tool-shell"
import { JsonCompareTool } from "./json-compare-tool"

export const metadata: Metadata = {
  title: "JSON Compare: Diff Two JSON Objects Online",
  description: "Paste two JSON documents and see every addition, removal and change. Runs in your browser.",
  alternates: { canonical: "/tools/json-compare" },
}

export default function Page() {
  return (
    <ToolShell
      slug="json-compare"
      steps={[
        "Paste the original JSON into the left panel, or drop a .json file on it. Load the sample to see a product record from a scraper run.",
        "Paste the updated JSON into the right panel. The diff appears immediately below.",
        "Switch between Split and Unified view. Split shows original and modified side by side; unified stacks the changes into one column.",
        "Download the diff report to get a JSON file listing every added, removed and changed field. Use the share button to send a link when both payloads fit in the URL.",
      ]}
      faqs={[
        {
          q: "Why do unchanged lines collapse?",
          a: "Long JSON files have a lot of context that did not change. Collapsing unchanged runs keeps the changed lines visible without scrolling past hundreds of identical lines. Click any collapsed section to expand it.",
        },
        {
          q: "My arrays show many changes even though only one item was added. Why?",
          a: "The diff sorts object keys before comparing, but array order is preserved. If an item was inserted at the start of an array, every subsequent item appears shifted. Reorder your arrays to put stable items first if you want cleaner array diffs.",
        },
        {
          q: "Is my JSON sent to a server?",
          a: "No. The diff runs entirely in your browser tab. Share links store the compressed data inside the URL hash, which is never sent to the server.",
        },
        {
          q: "Can I install the diff view in my own app?",
          a: "Yes. This tool is built from the datacn Dataset Diff component. Install it with npx shadcn@latest add @datacn/dataset-diff.",
        },
      ]}
    >
      <JsonCompareTool />
    </ToolShell>
  )
}
