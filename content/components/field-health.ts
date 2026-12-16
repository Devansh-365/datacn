import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "field-health",
  name: "Field Health",
  description:
    "Show per-field fill rates for the current run against the trailing-median baseline, plus item count vs expected. Flags drops like price filled in 9% of rows when it is usually 98%.",
  category: "monitoring",
  status: "live",
  wave: 3,
  files: ["registry/datacn/ui/field-health.tsx"],
  dependencies: ["@phosphor-icons/react"],
  registryDependencies: [
    "table",
    "badge",
    "skeleton",
    "https://ui.getascraper.com/r/monitoring.json",
  ],
  usage: `import { FieldHealth } from "@/components/ui/field-health"

<FieldHealth
  fields={[
    { field: "price", currentRate: 0.09, baselineRate: 0.98, status: "critical" },
    { field: "title", currentRate: 1.00, baselineRate: 1.00, status: "healthy" },
  ]}
  itemCount={{ current: 42, baseline: 487 }}
/>`,
  props: [
    {
      name: "fields",
      type: "FieldHealthItem[]",
      required: true,
      description:
        "Per-field fill rate data. Each item has field name, currentRate, baselineRate (0–1), and pre-computed status.",
    },
    {
      name: "itemCount",
      type: "{ current: number; baseline: number }",
      required: true,
      description:
        "Item count for the current run and the trailing-median baseline.",
    },
    {
      name: "degradedThreshold",
      type: "number",
      default: "0.1",
      description:
        "Minimum drop fraction before a field is flagged degraded. Default 0.1 (10 pp).",
    },
    {
      name: "criticalThreshold",
      type: "number",
      default: "0.3",
      description:
        "Drop fraction at which a field becomes critical. Default 0.3 (30 pp).",
    },
    {
      name: "history",
      type: "Record<string, number[]>",
      description:
        "Historical fill rates per field, most-recent last. Rendered as inline sparklines when at least 2 values are present.",
    },
    {
      name: "loading",
      type: "boolean",
      default: "false",
      description:
        "Render the skeleton layout in place of the component content.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes on the root element.",
    },
  ],
  accessibility: [
    'Fill rate bars use role="meter" with aria-valuenow, aria-valuemin, aria-valuemax, and aria-valuetext.',
    "Status columns show an icon and a text label. Color is never the only signal.",
    "The table has proper <th scope=\"col\"> headers.",
    'The view toggle uses aria-pressed and aria-label to describe its current state.',
    "Sparkline SVGs are aria-hidden; numeric values are present in the table cells and in the trend history table.",
    "Transition animations use motion-safe: so they are suppressed under prefers-reduced-motion.",
  ],
  whenToUse: [
    "Diagnosing a scraper run that finished successfully but returned fewer fields than usual.",
    "Catching silent data quality regressions before they propagate downstream.",
    "Comparing field coverage between the latest run and recent history.",
  ],
  whenNotToUse: [
    "Comparing two specific snapshots side by side. Use DatasetDiff for that.",
    "Showing live stream output as a run progresses. Use CrawlProgress or LogViewer instead.",
  ],
  related: ["crawl-progress", "runs-table", "credit-meter", "dataset-diff"],
}
