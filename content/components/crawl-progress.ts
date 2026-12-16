import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "crawl-progress",
  name: "Crawl Progress",
  description: "Show handled, queued and failed requests with a live rate and an ETA.",
  category: "monitoring",
  status: "live",
  wave: 2,
  files: ["registry/datacn/ui/crawl-progress.tsx"],
  dependencies: [],
  registryDependencies: [],
  usage: `import { CrawlProgress } from "@/components/ui/crawl-progress"

<CrawlProgress
  stats={{ handled: 450, total: 1200, queued: 320, failed: 5, startedAt: new Date(), ratePerMinute: 112 }}
  history={[80, 95, 108, 112, 115, 112]}
/>`,
  props: [
    { name: "stats", type: "CrawlStats", required: true, description: "Current crawl counters and timing." },
    { name: "history", type: "number[]", description: "Throughput samples (req/min) for the sparkline. Needs 2+ points." },
    { name: "loading", type: "boolean", default: "false", description: "Show a loading skeleton that mirrors the progress card layout." },
    { name: "className", type: "string", description: "Extra classes on the root element." },
  ],
  accessibility: [
    "The progress bar uses role=\"progressbar\" with aria-valuenow, aria-valuemin, aria-valuemax, and aria-valuetext.",
    "Indeterminate mode (no total) omits aria-valuemax.",
  ],
  whenToUse: [
    "Showing live actor run progress in a monitoring dashboard.",
    "Embedding a compact crawl summary in a run detail page.",
  ],
  whenNotToUse: [
    "Simple percentage bars without crawl-specific stats. Use CreditMeter instead.",
  ],
  related: ["credit-meter", "run-status-badge", "timeline"],
}
