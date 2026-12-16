import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "timeline",
  name: "Timeline",
  description: "Show each step of a run in order, with its status and timing.",
  category: "monitoring",
  status: "live",
  wave: 2,
  files: ["registry/datacn/ui/timeline.tsx"],
  dependencies: [],
  registryDependencies: [],
  usage: `import { Timeline } from "@/components/ui/timeline"
import events from "@/content/fixtures/timeline-events.json"

export function RunTimeline() {
  return <Timeline events={events} orientation="vertical" maxHeight={480} />
}`,
  props: [
    { name: "events", type: "TimelineEvent[]", required: true, description: "Array of events to render." },
    { name: "orientation", type: '"vertical" | "horizontal"', default: '"vertical"', description: "Layout direction." },
    { name: "maxHeight", type: "string | number", description: "Max height with overflow scroll." },
    { name: "loading", type: "boolean", default: "false", description: "Show a loading skeleton that mirrors the timeline layout." },
    { name: "className", type: "string", description: "Extra classes on the root element." },
  ],
  accessibility: [
    "Uses <ol> and <li> semantics for the event list.",
    "Each timestamp is a <time> element with a dateTime ISO attribute.",
    "Status is communicated with a sr-only label, not color alone.",
  ],
  whenToUse: [
    "Showing a run lifecycle: queued, started, errors, succeeded.",
    "Audit logs and activity feeds.",
    "Step-by-step process status.",
  ],
  whenNotToUse: [
    "More than a few hundred events. Consider a filterable table instead.",
    "Real-time logs. Use LogViewer instead.",
  ],
  related: ["log-viewer", "run-status-badge", "crawl-progress"],
}
