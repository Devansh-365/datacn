import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "dataset-diff",
  name: "Dataset Diff",
  description: "See what changed between two runs: added, removed and edited fields, side by side.",
  category: "viewers",
  status: "live",
  wave: 1,
  files: ["registry/datacn/ui/dataset-diff.tsx"],
  dependencies: ["diff", "@tanstack/react-virtual", "@phosphor-icons/react"],
  registryDependencies: ["button"],
  usage: `import { DatasetDiff } from "@/components/ui/dataset-diff"

export function RunComparison({ before, after }: { before: unknown; after: unknown }) {
  return <DatasetDiff original={before} modified={after} maxHeight={480} />
}`,
  props: [
    { name: "original", type: "unknown", required: true, description: "The left-side (before) JSON value." },
    { name: "modified", type: "unknown", required: true, description: "The right-side (after) JSON value." },
    { name: "mode", type: '"split" | "unified"', default: '"split"', description: "Split shows two columns; unified shows one column with inline changes." },
    { name: "expandedByDefault", type: "boolean", default: "false", description: "Show all lines including unchanged context on mount." },
    { name: "highlightChanges", type: "boolean", default: "true", description: "Color additions green, removals red and changes yellow." },
    { name: "maxHeight", type: "string | number", default: '"520px"', description: "Max height of the scroll area." },
    { name: "virtualize", type: "boolean | number", default: "1000", description: "Window the rows once their count passes this number." },
    { name: "onPathSelect", type: "(path: string) => void", description: "Called when a changed line is clicked with its inferred JSON path." },
    { name: "loading", type: "boolean", default: "false", description: "Show a loading skeleton that mirrors the diff viewer layout." },
    { name: "className", type: "string", description: "Extra classes for the root element." },
  ],
  keyboard: [
    { keys: "j / ArrowDown", action: "Move to the next change hunk" },
    { keys: "k / ArrowUp", action: "Move to the previous change hunk" },
  ],
  accessibility: [
    "Icons (+, -, ~) accompany color so changes are readable without color vision.",
    "The summary count (added, removed, changed) is in an aria-live region.",
    "Collapsed sections have an aria-label stating the line count.",
    "The diff area is focusable and announces j/k navigation.",
  ],
  whenToUse: [
    "You ran the same scraper twice and need to know which prices, stock flags or fields changed.",
    "You updated an extraction rule and want to verify the output changed only where expected.",
    "A downstream consumer reports unexpected data and you need to pinpoint the run where it shifted.",
  ],
  whenNotToUse: [
    "You want to browse a single JSON document. Use JSON Viewer for that.",
    "You are diffing plain text or non-JSON formats. The diff is computed on pretty-printed JSON with sorted keys.",
  ],
  related: ["json-viewer", "dataset-table"],
  tool: "json-compare",
}
