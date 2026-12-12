"use client"

import { CronBuilder } from "@/registry/datacn/ui/cron-builder"

export default function CronBuilderDemo() {
  return (
    <CronBuilder
      value="0 9 * * 1-5"
      showNextRuns={5}
    />
  )
}
