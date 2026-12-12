"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

// ---- Types -----------------------------------------------------------------

export interface CostItem {
  label: string
  quantity: number
  unit: string
  unitCost: number
  subtotal: number
}

export interface CostBreakdownProps {
  items: CostItem[]
  currency?: string
  showPercentBars?: boolean
  className?: string
}

// ---- Formatting ------------------------------------------------------------

function fmt(value: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(value)
}

function fmtTotal(value: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

function fmtQty(qty: number): string {
  if (Number.isInteger(qty)) return qty.toLocaleString()
  return qty.toLocaleString(undefined, { maximumFractionDigits: 3 })
}

// ---- Component -------------------------------------------------------------

export function CostBreakdown({
  items,
  currency = "USD",
  showPercentBars = true,
  className,
}: CostBreakdownProps) {
  const total = items.reduce((sum, item) => sum + item.subtotal, 0)

  return (
    <div
      data-slot="cost-breakdown"
      className={cn("overflow-hidden rounded-lg border bg-card text-[13px]", className)}
      aria-label="Cost breakdown"
    >
      <table className="w-full caption-bottom">
        <thead className="[&_tr]:border-b">
          <tr>
            <th
              scope="col"
              className="h-9 px-3 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              Item
            </th>
            <th
              scope="col"
              className="h-9 px-3 text-right text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              Qty
            </th>
            <th
              scope="col"
              className="h-9 px-3 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              Unit
            </th>
            <th
              scope="col"
              className="h-9 px-3 text-right text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              Unit cost
            </th>
            <th
              scope="col"
              className="h-9 px-3 text-right text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              Subtotal
            </th>
          </tr>
        </thead>
        <tbody className="[&_tr:last-child]:border-0">
          {items.map((item) => {
            const pct = total > 0 ? (item.subtotal / total) * 100 : 0
            return (
              <tr
                key={item.label}
                className="border-b transition-colors duration-100 hover:bg-foreground/[0.03]"
              >
                <td className="px-3 py-2 font-medium text-foreground">
                  {item.label}
                </td>
                <td className="px-3 py-2 text-right font-mono text-[12px] tabular-nums text-muted-foreground">
                  {fmtQty(item.quantity)}
                </td>
                <td className="px-3 py-2 font-mono text-[12px] text-muted-foreground">
                  {item.unit}
                </td>
                <td className="px-3 py-2 text-right font-mono text-[12px] tabular-nums text-muted-foreground">
                  {fmt(item.unitCost, currency)}
                </td>
                <td className="relative px-3 py-2 text-right font-mono text-[12px] tabular-nums text-foreground">
                  {showPercentBars && (
                    <div
                      className="absolute inset-y-0 left-0 bg-brand/[0.07] transition-[width] duration-300"
                      style={{ width: `${pct}%` }}
                      role="presentation"
                      aria-label={`${pct.toFixed(1)}% of total`}
                    />
                  )}
                  <span className="relative">{fmt(item.subtotal, currency)}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot className="border-t border-border/60">
          <tr>
            <td
              className="px-3 py-2.5 text-[13px] font-semibold text-foreground"
              colSpan={4}
            >
              Total
            </td>
            <td className="px-3 py-2.5 text-right font-mono text-[12px] font-semibold tabular-nums text-foreground">
              {fmtTotal(total, currency)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
