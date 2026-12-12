"use client"

import { CreditMeter } from "@/registry/datacn/ui/credit-meter"

export default function CreditMeterDemo() {
  return (
    <div className="flex flex-col gap-6 p-4 max-w-sm">
      <CreditMeter
        label="API credits"
        used={2100}
        total={10000}
        unit="credits"
        resetsOn="Jan 1, 2027"
      />

      <CreditMeter
        label="Monthly spend"
        used={68.5}
        total={100}
        format="currency"
        resetsOn="Feb 1, 2027"
      />

      <CreditMeter
        label="Storage"
        used={7200}
        total={10000}
        unit="MB"
        warningThreshold={0.6}
        errorThreshold={0.85}
      />

      <CreditMeter
        label="Compute hours"
        used={9500}
        total={10000}
        unit="hours"
      />
    </div>
  )
}
