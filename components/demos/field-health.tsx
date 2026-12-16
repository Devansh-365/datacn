"use client"

import { FieldHealth } from "@/registry/datacn/ui/field-health"
import type { FieldHealthItem } from "@/registry/datacn/ui/field-health"
import fixture from "@/content/fixtures/field-health.json"

export default function FieldHealthDemo() {
  return (
    <div className="p-4 max-w-2xl">
      <FieldHealth
        fields={fixture.fields as FieldHealthItem[]}
        itemCount={fixture.itemCount}
        history={fixture.history}
      />
    </div>
  )
}
