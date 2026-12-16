import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "run-status-badge",
  name: "Run Status Badge",
  description: "A badge for every run state, with an icon and a label so it reads without color.",
  category: "monitoring",
  status: "live",
  wave: 2,
  files: ["registry/datacn/ui/run-status-badge.tsx"],
  dependencies: ["@phosphor-icons/react"],
  registryDependencies: ["skeleton"],
  usage: `import { RunStatusBadge } from "@/components/ui/run-status-badge"

<RunStatusBadge status="RUNNING" />
<RunStatusBadge status="SUCCEEDED" />
<RunStatusBadge status="FAILED" size="sm" />`,
  props: [
    {
      name: "status",
      type: "RunStatus",
      required: true,
      description: "One of READY, RUNNING, SUCCEEDED, FAILED, TIMED_OUT, TIMING_OUT, ABORTED, ABORTING.",
    },
    {
      name: "size",
      type: '"sm" | "md"',
      default: '"md"',
      description: "Badge height: sm is 20px, md is 24px.",
    },
    {
      name: "loading",
      type: "boolean",
      default: "false",
      description: "Show a skeleton pill placeholder while the status is loading.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes applied to the root element.",
    },
  ],
  accessibility: [
    "Icon plus label are always rendered together so color is never the only signal.",
    "A sr-only span repeats the status label for screen readers.",
    "RUNNING uses a spinning Loader2 icon; other active states (TIMING_OUT, ABORTING) use a pulsing dot.",
  ],
  whenToUse: [
    "Anywhere a run status needs to be communicated at a glance: runs tables, run detail pages, dashboards.",
    "Import runStatusMeta from the same file to reuse label/tone/icon in custom components.",
  ],
  whenNotToUse: [
    "Long-running progress with a percentage. Use CrawlProgress instead.",
    "Generic state badges unrelated to actor runs.",
  ],
  related: ["runs-table", "crawl-progress", "credit-meter"],
}
