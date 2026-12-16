import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "runs-table",
  name: "Runs Table",
  description: "List past runs with status, duration, item count and cost.",
  category: "tables",
  status: "live",
  wave: 2,
  files: ["registry/datacn/ui/runs-table.tsx"],
  dependencies: ["@phosphor-icons/react"],
  registryDependencies: ["https://ui.getascraper.com/r/dataset-table.json"],
  usage: `import { RunsTable } from "@/components/ui/runs-table"
import type { Run } from "@/components/ui/runs-table"

export function ActorRuns({ runs }: { runs: Run[] }) {
  return <RunsTable runs={runs} onRowClick={(run) => console.log(run.id)} />
}`,
  props: [
    { name: "runs", type: "Run[]", required: true, description: "Array of run objects to display." },
    { name: "onRowClick", type: "(run: Run) => void", description: "Called when a row is clicked." },
    { name: "loading", type: "boolean", default: "false", description: "Show a loading skeleton that mirrors the table layout." },
    { name: "className", type: "string", description: "Extra classes for the root element." },
  ],
  accessibility: [
    "Status pills include an aria-label with the full status text.",
    "Timestamps use <time> with an ISO datetime attribute and a human-readable title.",
    "Inherits full keyboard and screen-reader support from Dataset Table.",
  ],
  whenToUse: [
    "Showing a user their run history with quick status, cost and item count per run.",
    "Any dashboard where users need to compare runs or export the list.",
  ],
  whenNotToUse: [
    "Generic data tables. RunsTable expects the Run shape. Use DatasetTable directly.",
    "Live dashboards that need sub-second updates. RunsTable polls nothing.",
  ],
  related: ["dataset-table", "cost-breakdown"],
}
