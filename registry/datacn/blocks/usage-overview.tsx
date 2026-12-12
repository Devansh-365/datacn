"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { CreditMeter } from "@/registry/datacn/ui/credit-meter"
import { CostBreakdown, type CostItem } from "@/registry/datacn/ui/cost-breakdown"
import { RunsTable, type Run } from "@/registry/datacn/ui/runs-table"

export interface UsageOverviewProps {
  /** Compute units used in the current period. */
  computeUsed: number
  /** Total compute unit allowance. */
  computeTotal: number
  /** Proxy data transferred in GB. */
  proxyUsed: number
  /** Total proxy allowance in GB. */
  proxyTotal: number
  /** Itemized cost lines for the current billing period. */
  costItems: CostItem[]
  /** Recent actor runs to show at the bottom. */
  runs: Run[]
  /** Text shown below the compute meter, e.g. "Resets Jan 1". */
  computeResetsOn?: string
  /** Text shown below the proxy meter. */
  proxyResetsOn?: string
  /** ISO 4217 currency code for cost display. Default "USD". */
  currency?: string
  className?: string
}

export function UsageOverview({
  computeUsed,
  computeTotal,
  proxyUsed,
  proxyTotal,
  costItems,
  runs,
  computeResetsOn,
  proxyResetsOn,
  currency = "USD",
  className,
}: UsageOverviewProps) {
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      {/* Budget meters */}
      <section aria-label="Budget usage">
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Budget
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border bg-card p-4">
            <CreditMeter
              used={computeUsed}
              total={computeTotal}
              label="Compute"
              format="units"
              unit="CU"
              resetsOn={computeResetsOn}
            />
          </div>
          <div className="rounded-lg border bg-card p-4">
            <CreditMeter
              used={proxyUsed}
              total={proxyTotal}
              label="Proxy data"
              format="units"
              unit="GB"
              resetsOn={proxyResetsOn}
            />
          </div>
        </div>
      </section>

      {/* Cost breakdown */}
      <section aria-label="Cost breakdown">
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Current period
        </h2>
        <CostBreakdown items={costItems} currency={currency} showPercentBars />
      </section>

      {/* Recent runs */}
      <section aria-label="Recent runs">
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Recent runs
        </h2>
        <RunsTable runs={runs} />
      </section>
    </div>
  )
}
