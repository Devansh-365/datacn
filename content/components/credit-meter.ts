import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "credit-meter",
  name: "Credit Meter",
  description: "Show how much of a plan or budget is used, and warn before it runs out.",
  category: "monitoring",
  status: "live",
  wave: 2,
  files: ["registry/datacn/ui/credit-meter.tsx"],
  dependencies: [],
  registryDependencies: ["skeleton"],
  usage: `import { CreditMeter } from "@/components/ui/credit-meter"

<CreditMeter label="API credits" used={7200} total={10000} />
<CreditMeter label="Monthly spend" used={87} total={100} format="currency" resetsOn="Jan 1" />`,
  props: [
    { name: "used", type: "number", required: true, description: "Amount consumed." },
    { name: "total", type: "number", required: true, description: "Total available." },
    { name: "label", type: "string", description: "Label shown above the bar." },
    { name: "format", type: '"currency" | "units" | ((v: number) => string)', default: '"units"', description: "How to format used/total values." },
    { name: "unit", type: "string", default: '"credits"', description: "Unit suffix when format is units." },
    { name: "warningThreshold", type: "number", default: "0.7", description: "Fraction at which the bar turns warning." },
    { name: "errorThreshold", type: "number", default: "0.9", description: "Fraction at which the bar turns error." },
    { name: "resetsOn", type: "string", description: "Optional reset date string shown below the bar." },
    { name: "loading", type: "boolean", default: "false", description: "Show a skeleton placeholder while data is loading." },
    { name: "className", type: "string", description: "Extra classes on the root element." },
  ],
  accessibility: [
    "The bar uses role=\"meter\" with aria-valuenow, aria-valuemin, aria-valuemax, and aria-valuetext.",
    "Color shift is accompanied by a numeric percentage label, so color is never the only signal.",
  ],
  whenToUse: [
    "Showing API credit consumption on a billing dashboard.",
    "Displaying monthly spend against a budget.",
    "Any bounded resource where thresholds matter.",
  ],
  whenNotToUse: [
    "Unbounded or unknown totals. Use CrawlProgress for indefinite operations.",
  ],
  related: ["crawl-progress", "run-status-badge"],
}
