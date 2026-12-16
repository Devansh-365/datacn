import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "json-viewer",
  name: "JSON Viewer",
  description: "Browse any JSON payload as a tree, search it and copy the path to any value.",
  category: "viewers",
  status: "live",
  wave: 1,
  files: ["registry/datacn/ui/json-viewer.tsx"],
  dependencies: ["@tanstack/react-virtual", "@phosphor-icons/react"],
  registryDependencies: ["button", "input"],
  usage: `import { JsonViewer } from "@/components/ui/json-viewer"

export function RunOutput({ run }: { run: unknown }) {
  return <JsonViewer data={run} defaultExpanded={1} maxHeight={480} />
}`,
  props: [
    { name: "data", type: "unknown", required: true, description: "The JSON value to display." },
    { name: "defaultExpanded", type: "boolean | number", default: "1", description: "true expands every node, a number expands to that depth." },
    { name: "searchable", type: "boolean", default: "true", description: "Show the search input. Matches auto-expand their parents." },
    { name: "copyable", type: "boolean", default: "true", description: "Show copy path and copy value actions on each row." },
    { name: "maxHeight", type: "string | number", default: '"600px"', description: "Max height of the scroll area." },
    { name: "virtualize", type: "boolean | number", default: "5000", description: "Window the rows once the visible count passes this number." },
    { name: "onSelect", type: "(path: string, value: unknown) => void", description: "Called when a node is clicked or focused with the keyboard." },
    { name: "highlightPaths", type: "string[]", description: "JSONPaths to highlight, such as $.status." },
    { name: "label", type: "string", default: '"JSON document"', description: "Accessible name for the tree." },
    { name: "loading", type: "boolean", default: "false", description: "Show a loading skeleton that mirrors the viewer layout." },
    { name: "className", type: "string", description: "Extra classes for the root element." },
  ],
  keyboard: [
    { keys: "↑ ↓", action: "Move between rows" },
    { keys: "→", action: "Expand a node, or move to its first child" },
    { keys: "←", action: "Collapse a node, or move to its parent" },
    { keys: "Enter / Space", action: "Toggle the focused node" },
    { keys: "Home / End", action: "Jump to the first or last row" },
    { keys: "⌘C / Ctrl+C", action: "Copy the focused node as JSON" },
  ],
  accessibility: [
    "Uses role=\"tree\" and role=\"treeitem\" with aria-level and aria-expanded.",
    "Roving tabindex: one row is tabbable, arrow keys move focus.",
    "The search result count is announced through an aria-live region.",
    "Types are shown with color and with their literal syntax, so color is never the only signal.",
  ],
  whenToUse: [
    "Showing raw run output, API responses or webhook payloads.",
    "Debug panels where people need to find a key and copy its path.",
    "Payloads with thousands of nodes, where a plain <pre> becomes unreadable.",
  ],
  whenNotToUse: [
    "Arrays of flat records. Use Dataset Table so people can sort and export.",
    "Comparing two payloads. Use Dataset Diff.",
    "Editing JSON. This is a read-only viewer.",
  ],
  related: ["dataset-diff", "dataset-table", "log-viewer"],
  tool: "json-viewer",
}
