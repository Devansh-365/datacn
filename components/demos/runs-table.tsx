"use client"

import { RunsTable } from "@/registry/datacn/ui/runs-table"
import type { Run } from "@/registry/datacn/ui/runs-table"
import runs from "@/content/fixtures/runs.json"

export default function RunsTableDemo() {
  return (
    <RunsTable
      runs={runs as Run[]}
      onRowClick={(run) => console.log("Run clicked:", run.id)}
    />
  )
}
