"use client"

import { DatasetTable } from "@/registry/datacn/ui/dataset-table"
import products from "@/content/fixtures/dataset.json"

export default function DatasetTableDemo() {
  return (
    <DatasetTable
      data={products as Record<string, unknown>[]}
      sortable
      filterable
      pagination={{ pageSize: 10 }}
      exportable
      exportFilename="products"
      maxHeight={440}
    />
  )
}
