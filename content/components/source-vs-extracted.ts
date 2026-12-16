import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "source-vs-extracted",
  name: "Source vs Extracted",
  description: "Put the page screenshot next to the extracted fields so anyone can check the data against the source.",
  category: "viewers",
  status: "live",
  wave: 2,
  files: ["registry/datacn/ui/source-vs-extracted.tsx"],
  dependencies: [],
  registryDependencies: [],
  usage: `import { SourceVsExtracted } from "@/components/ui/source-vs-extracted"

export function ResultInspector({ screenshot, fields }: { screenshot: string; fields: ExtractedField[] }) {
  return <SourceVsExtracted screenshot={screenshot} fields={fields} />
}`,
  props: [
    { name: "screenshot", type: "string", required: true, description: "URL or data URI of the page screenshot shown on the left." },
    { name: "fields", type: "ExtractedField[]", required: true, description: "Extracted fields with optional bounding boxes (in percent of image size)." },
    { name: "highlightOnHover", type: "boolean", default: "true", description: "Highlight the source region when hovering or focusing a field." },
    { name: "screenshotAlt", type: "string", default: '"Source page screenshot"', description: "Alt text for the screenshot image." },
    { name: "loading", type: "boolean", default: "false", description: "Show a loading skeleton that mirrors the screenshot and fields layout." },
    { name: "className", type: "string", description: "Extra classes for the root element." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move between extracted fields" },
    { keys: "Focus", action: "Highlights the corresponding screenshot region" },
  ],
  accessibility: [
    "The fields panel uses role=\"list\" with role=\"listitem\" per field.",
    "Each field has an aria-label combining the key and value.",
    "Highlight boxes are aria-hidden; the highlight state is also shown by background color on the field row.",
    "All fields are keyboard-reachable via Tab.",
  ],
  whenToUse: [
    "You have a screenshot from the scraper and want to show exactly where each value came from.",
    "A client or reviewer questions whether a price or title is correct and you need to point at the source.",
    "You are building QA tooling and want engineers to see extraction boxes overlaid on the page.",
  ],
  whenNotToUse: [
    "You have no screenshot. Use JSON Viewer to browse the extracted data on its own.",
    "The scraper returns hundreds of rows. Use Dataset Table so the data is sortable and filterable.",
  ],
  related: ["json-viewer", "dataset-table", "dataset-diff"],
}
