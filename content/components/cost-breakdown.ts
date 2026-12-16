import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "cost-breakdown",
  name: "Cost Breakdown",
  description: "Break a run's cost into line items, with a total at the bottom.",
  category: "tables",
  status: "live",
  wave: 2,
  files: ["registry/datacn/ui/cost-breakdown.tsx"],
  dependencies: [],
  registryDependencies: ["skeleton"],
  usage: `import { CostBreakdown } from "@/components/ui/cost-breakdown"

const items = [
  { label: "Compute units", quantity: 128.4, unit: "CU", unitCost: 0.004, subtotal: 0.5136 },
  { label: "Residential proxy", quantity: 1.84, unit: "GB", unitCost: 8.0, subtotal: 14.72 },
]

export function Usage() {
  return <CostBreakdown items={items} currency="USD" showPercentBars />
}`,
  props: [
    { name: "items", type: "CostItem[]", required: true, description: "Line items. Each needs label, quantity, unit, unitCost, subtotal." },
    { name: "currency", type: "string", default: '"USD"', description: "ISO 4217 currency code passed to Intl.NumberFormat." },
    { name: "showPercentBars", type: "boolean", default: "true", description: "Shade each subtotal by its share of the total." },
    { name: "loading", type: "boolean", default: "false", description: "Show a skeleton placeholder while data is loading." },
    { name: "className", type: "string", description: "Extra classes for the root element." },
  ],
  accessibility: [
    "Uses semantic <table> with <thead>, <tbody> and <tfoot>.",
    "th scope=\"col\" on every header.",
    "Percent bars are marked role=\"presentation\" with an aria-label for the percentage.",
    "The root element carries aria-label=\"Cost breakdown\".",
  ],
  whenToUse: [
    "Showing a user exactly where their money went after a run: compute, proxy, storage.",
    "Any receipt-style breakdown with quantity, unit price and a total.",
  ],
  whenNotToUse: [
    "Large datasets with many rows. Use DatasetTable instead.",
    "Trend data or charts. CostBreakdown is a static table.",
  ],
  related: ["runs-table", "dataset-table"],
}
