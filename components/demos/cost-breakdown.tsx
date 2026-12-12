"use client"

import { CostBreakdown } from "@/registry/datacn/ui/cost-breakdown"
import type { CostItem } from "@/registry/datacn/ui/cost-breakdown"
import costs from "@/content/fixtures/costs.json"

export default function CostBreakdownDemo() {
  return (
    <CostBreakdown
      items={costs as CostItem[]}
      currency="USD"
      showPercentBars
    />
  )
}
