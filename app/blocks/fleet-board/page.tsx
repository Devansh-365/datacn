import type { Metadata } from "next"
import { FleetBoard } from "@/registry/datacn/blocks/fleet-board"
import type { FleetScraper } from "@/registry/datacn/blocks/fleet-board"
import scrapers from "@/content/fixtures/fleet-board.json"

export const metadata: Metadata = {
  title: "Fleet Board",
  description:
    "Monitor all your scrapers at once. Spot silently stale and degraded scrapers before they cause data quality issues.",
}

export default function FleetBoardDemoPage() {
  return (
    <div className="container-page py-8 pb-20">
      <FleetBoard
        scrapers={scrapers as FleetScraper[]}
        staleAfterHours={24}
      />
    </div>
  )
}
