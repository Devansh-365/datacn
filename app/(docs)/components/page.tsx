import type { Metadata } from "next"
import { components } from "@/content/components"
import { ComponentGrid } from "@/components/site/component-grid"

export const metadata: Metadata = {
  title: "Components",
  description: "shadcn components for data pipelines and scraping apps: JSON viewers, diffs, tables, forms and run monitoring.",
}

export default function ComponentsPage() {
  const live = components.filter((c) => c.status === "live").length
  return (
    <div>
      <h1 className="text-[42px] leading-tight">Components</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        {live === components.length
          ? `${components.length} components for scraper and data pipeline screens.`
          : `${live} of ${components.length} components are ready, with more on the way.`}{" "}
        Each one installs with one shadcn command and comes with a prompt you can paste into your coding agent.
      </p>
      <div className="mt-10">
        <ComponentGrid items={components} />
      </div>
    </div>
  )
}
