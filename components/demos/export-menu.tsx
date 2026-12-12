"use client"

import { toast } from "sonner"
import { ExportMenu } from "@/registry/datacn/ui/export-menu"
import dataset from "@/content/fixtures/dataset.json"

const rows = (dataset as Record<string, unknown>[]).slice(0, 20)

export default function ExportMenuDemo() {
  return (
    <div className="flex flex-col items-center gap-3">
      <ExportMenu
        data={rows}
        filename="products"
        onExport={(format, count) => toast.success(`Downloaded ${count} rows as ${format.toUpperCase()}`)}
      />
      <p className="text-xs text-muted-foreground">
        Downloads the first {rows.length} scraped products in the format you pick.
      </p>
    </div>
  )
}
