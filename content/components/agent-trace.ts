import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "agent-trace",
  name: "Agent Trace",
  description:
    "Step-through view of an AI scraping agent run: pages visited, tool calls, model usage, extracted fields, and cost per step.",
  category: "viewers",
  status: "live",
  wave: 3,
  files: ["registry/datacn/ui/agent-trace.tsx"],
  dependencies: ["@phosphor-icons/react"],
  registryDependencies: [
    "trace",
    "button",
    "skeleton",
    "https://ui.getascraper.com/r/json-viewer.json",
  ],
  usage: `import { AgentTrace } from "@/components/ui/agent-trace"
import type { AgentStep } from "@/components/ui/agent-trace"

const steps: AgentStep[] = [
  {
    id: "run-1",
    kind: "agent",
    title: "Scrape product page",
    status: "success",
    durationMs: 3200,
    children: [
      {
        id: "page-1",
        kind: "page",
        title: "Product detail page",
        status: "success",
        url: "https://example.com/products/widget",
        durationMs: 1100,
        children: [
          {
            id: "tool-1",
            kind: "tool",
            title: "fetch_html",
            status: "success",
            durationMs: 820,
            toolInput: { url: "https://example.com/products/widget" },
            toolOutput: { status: 200, bytes: 32000 },
          },
        ],
      },
    ],
  },
]

export function RunTrace() {
  return <AgentTrace steps={steps} defaultExpanded />
}`,
  props: [
    {
      name: "steps",
      type: "AgentStep[]",
      required: true,
      description: "Root-level steps. Each step may have nested children.",
    },
    {
      name: "defaultExpanded",
      type: "boolean",
      default: "false",
      description: "Expand all collapsible steps on first render.",
    },
    {
      name: "replay",
      type: "boolean",
      default: "false",
      description:
        "Show Previous, Play and Next controls for stepping through the trace.",
    },
    {
      name: "onStepChange",
      type: "(step: AgentStep) => void",
      description: "Called whenever the active step changes in replay mode.",
    },
    {
      name: "loading",
      type: "boolean",
      default: "false",
      description: "Render the loading skeleton in place of the trace.",
    },
    {
      name: "formatCost",
      type: "(usd: number) => string",
      description:
        "Override the default cost formatter. Receives a USD amount and returns a display string.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes on the root element.",
    },
  ],
  keyboard: [
    {
      keys: "← →",
      action: "Move to the previous or next step in replay mode",
    },
  ],
  accessibility: [
    "The trace container has role='tree' and aria-label.",
    "Each step has role='treeitem' with aria-expanded on collapsible rows.",
    "Status is announced with a visually-hidden prefix, never color alone.",
    "Replay controls are grouped in a role='toolbar' with descriptive aria-labels.",
    "Play auto-advance is disabled when prefers-reduced-motion is set.",
  ],
  whenToUse: [
    "Showing what an AI scraping agent did, step by step.",
    "Debugging a failed or unexpected agent run.",
    "Presenting cost and token usage per step to end users.",
    "Replaying an agent trace alongside a screenshot pane.",
  ],
  whenNotToUse: [
    "A flat list of run events. Use Timeline instead.",
    "Real-time log output. Use Log Viewer instead.",
    "Comparing two runs. Build a diff view from two AgentTrace components.",
  ],
  related: ["timeline", "log-viewer", "json-viewer"],
}
