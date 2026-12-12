"use client"

import { JsonViewer } from "@/registry/datacn/ui/json-viewer"
import run from "@/content/fixtures/apify-run.json"

export default function JsonViewerDemo() {
  return <JsonViewer data={run} defaultExpanded={1} maxHeight={360} highlightPaths={["$.status"]} label="Apify run output" />
}
