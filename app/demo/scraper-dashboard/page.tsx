import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRightIcon } from "@phosphor-icons/react/ssr"
import { ScraperDashboard } from "@/components/dashboard/scraper-dashboard"

export const metadata: Metadata = {
  title: "Scraper dashboard demo",
  description:
    "A complete scraper run dashboard built from datacn components. Monitor live runs, browse datasets, configure schedules, and edit scraper input.",
}

export default function DemoPage() {
  return (
    <div className="container-content pb-20 pt-16">
      {/* Intro strip */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            Live demo
          </p>
          <h1 className="mt-1.5 font-display text-[26px] font-semibold leading-tight tracking-tight">
            Scraper dashboard
          </h1>
          <p className="mt-2 max-w-[480px] text-[14px] leading-relaxed text-muted-foreground">
            Every panel in this frame is a standalone datacn component. Install
            only what your project needs. Click Run again to watch the simulation
            advance in real time.
          </p>
        </div>
        <Link
          href="/components"
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-border px-3.5 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground sm:self-auto"
        >
          Browse components
          <ArrowRightIcon className="size-3" aria-hidden />
        </Link>
      </div>

      {/* Dashboard frame */}
      <ScraperDashboard />
    </div>
  )
}
