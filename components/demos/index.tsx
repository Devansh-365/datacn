import dynamic from "next/dynamic"
import type { ComponentType } from "react"

export const demos: Record<string, ComponentType> = {
  "json-viewer": dynamic(() => import("./json-viewer")),
  "dataset-diff": dynamic(() => import("./dataset-diff")),
  "dataset-table": dynamic(() => import("./dataset-table")),
  "export-menu": dynamic(() => import("./export-menu")),
  "input-schema-form": dynamic(() => import("./input-schema-form")),
  "cron-builder": dynamic(() => import("./cron-builder")),
  "timeline": dynamic(() => import("./timeline")),
  "log-viewer": dynamic(() => import("./log-viewer")),
  "source-vs-extracted": dynamic(() => import("./source-vs-extracted")),
  "crawl-progress": dynamic(() => import("./crawl-progress")),
  "run-status-badge": dynamic(() => import("./run-status-badge")),
  "runs-table": dynamic(() => import("./runs-table")),
  "credit-meter": dynamic(() => import("./credit-meter")),
  "cost-breakdown": dynamic(() => import("./cost-breakdown")),
  "url-list-input": dynamic(() => import("./url-list-input")),
  "change-feed": dynamic(() => import("./change-feed")),
  "field-health": dynamic(() => import("./field-health")),
  "alert-rules": dynamic(() => import("./alert-rules")),
  "webhook-deliveries": dynamic(() => import("./webhook-deliveries")),
  "proxy-health": dynamic(() => import("./proxy-health")),
  "results-map": dynamic(() => import("./results-map")),
  "agent-trace": dynamic(() => import("./agent-trace")),
}
