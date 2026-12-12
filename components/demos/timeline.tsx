"use client"

import { Timeline } from "@/registry/datacn/ui/timeline"
import type { TimelineEvent } from "@/registry/datacn/ui/timeline"
import events from "@/content/fixtures/timeline-events.json"

const typedEvents = events as TimelineEvent[]

export default function TimelineDemo() {
  return (
    <div className="flex flex-col gap-8 p-4">
      <section>
        <p className="mb-3 text-[13px] text-muted-foreground">Vertical (default): one scraper run, start to finish</p>
        <Timeline events={typedEvents} maxHeight={420} />
      </section>

      <section>
        <p className="mb-3 text-[13px] text-muted-foreground">Horizontal: the same events</p>
        <Timeline events={typedEvents.slice(0, 6)} orientation="horizontal" />
      </section>
    </div>
  )
}
