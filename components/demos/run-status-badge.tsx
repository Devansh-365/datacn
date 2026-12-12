"use client"

import { RunStatusBadge, runStatusMeta } from "@/registry/datacn/ui/run-status-badge"
import type { RunStatus } from "@/registry/datacn/ui/run-status-badge"

const ALL_STATUSES: RunStatus[] = [
  "READY",
  "RUNNING",
  "SUCCEEDED",
  "FAILED",
  "TIMED_OUT",
  "TIMING_OUT",
  "ABORTED",
  "ABORTING",
]

export default function RunStatusBadgeDemo() {
  return (
    <div className="flex flex-col gap-6 p-4">
      <section>
        <p className="mb-3 text-[13px] text-muted-foreground">All statuses, md size (default)</p>
        <div className="flex flex-wrap gap-2">
          {ALL_STATUSES.map((status) => (
            <RunStatusBadge key={status} status={status} />
          ))}
        </div>
      </section>

      <section>
        <p className="mb-3 text-[13px] text-muted-foreground">All statuses, sm size</p>
        <div className="flex flex-wrap gap-2">
          {ALL_STATUSES.map((status) => (
            <RunStatusBadge key={status} status={status} size="sm" />
          ))}
        </div>
      </section>

      <section>
        <p className="mb-3 text-[13px] text-muted-foreground">runStatusMeta map (for use in other components)</p>
        <div className="rounded-lg border bg-card p-3">
          <table className="w-full text-[12.5px] font-mono">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="pb-2 font-normal">Status</th>
                <th className="pb-2 font-normal">Label</th>
                <th className="pb-2 font-normal">Tone</th>
                <th className="pb-2 font-normal">Pulse</th>
              </tr>
            </thead>
            <tbody>
              {ALL_STATUSES.map((status) => {
                const m = runStatusMeta[status]
                return (
                  <tr key={status} className="border-t border-border/50">
                    <td className="py-1 text-json-key">{status}</td>
                    <td className="py-1">{m.label}</td>
                    <td className="py-1 text-muted-foreground">{m.tone}</td>
                    <td className="py-1 text-muted-foreground">{m.pulse ? "yes" : "no"}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
