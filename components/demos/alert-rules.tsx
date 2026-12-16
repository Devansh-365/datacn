"use client"

import { AlertRules } from "@/registry/datacn/ui/alert-rules"
import type { AlertRule } from "@/registry/datacn/ui/alert-rules"
import fixture from "@/content/fixtures/alert-rules.json"

export default function AlertRulesDemo() {
  return (
    <AlertRules
      defaultValue={fixture as AlertRule[]}
      fields={["price", "title", "url", "image", "rating", "stock"]}
      scrapers={[
        { id: "scraper-products", name: "Product scraper" },
        { id: "scraper-maps", name: "Maps scraper" },
        { id: "scraper-reviews", name: "Review scraper" },
      ]}
      onTest={(rule) => console.log("Test alert for", rule.name)}
    />
  )
}
