"use client"

import { DatasetDiff } from "@/registry/datacn/ui/dataset-diff"
import v1 from "@/content/fixtures/diff-product-v1.json"
import v2 from "@/content/fixtures/diff-product-v2.json"

export default function DatasetDiffDemo() {
  return (
    <DatasetDiff
      original={v1}
      modified={v2}
      maxHeight={380}
    />
  )
}
