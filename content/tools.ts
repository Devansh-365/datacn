import { getComponent } from "./components"

export interface ToolMeta {
  slug: string
  name: string
  title: string
  description: string
  component: string
}

export const tools: ToolMeta[] = [
  { slug: "json-viewer", name: "JSON Viewer", title: "JSON Viewer Online: Format, Search, Explore", description: "Paste or drop a JSON file, search it and copy the path to any value.", component: "json-viewer" },
  { slug: "json-compare", name: "JSON Compare", title: "JSON Compare: Diff Two JSON Objects Online", description: "Paste two JSON documents and see exactly what was added, removed or changed.", component: "dataset-diff" },
  { slug: "cron-generator", name: "Cron Generator", title: "Cron Expression Generator and Explainer", description: "Build a cron expression from dropdowns, read it in plain English and see when it runs next.", component: "cron-builder" },
  { slug: "json-to-csv", name: "JSON to CSV", title: "JSON to CSV Converter Online", description: "Turn a JSON array into a spreadsheet and download it as CSV or Excel.", component: "dataset-table" },
  { slug: "csv-viewer", name: "CSV Viewer", title: "CSV Viewer Online: View, Sort, Filter CSV Files", description: "Open a large CSV as a table you can sort and filter, without uploading it.", component: "dataset-table" },
  { slug: "jsonl-viewer", name: "JSONL Viewer", title: "JSONL Viewer: Browse JSON Lines Files Online", description: "Open a JSON Lines export as a table and see which lines fail to parse.", component: "dataset-table" },
]

export const isToolLive = (t: ToolMeta) => getComponent(t.component)?.status === "live"

export const getTool = (slug: string) => tools.find((t) => t.slug === slug)
