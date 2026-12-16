"use client"

import { ChangeFeed } from "@/registry/datacn/ui/change-feed"
import type { ChangeEvent } from "@/registry/datacn/ui/change-feed"
import events from "@/content/fixtures/change-feed.json"

export default function ChangeFeedDemo() {
  return (
    <ChangeFeed
      events={events as ChangeEvent[]}
      keyField="name"
      fields={{
        price: { label: "Price", format: (v) => `$${v}` },
        stock: { label: "Stock" },
        rating: { label: "Rating" },
      }}
    />
  )
}
