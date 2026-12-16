"use client"

import { AgentTrace } from "@/registry/datacn/ui/agent-trace"
import type { AgentStep } from "@/registry/datacn/ui/agent-trace"
import fixture from "@/content/fixtures/agent-trace.json"

const steps = (fixture as { steps: AgentStep[] }).steps

export default function AgentTraceDemo() {
  return (
    <div className="flex flex-col gap-10 p-4">
      <section>
        <p className="mb-3 text-[13px] text-muted-foreground">
          Default view: collapsed tree, click any row to expand
        </p>
        <AgentTrace steps={steps} />
      </section>

      <section>
        <p className="mb-3 text-[13px] text-muted-foreground">
          Expanded on load
        </p>
        <AgentTrace steps={steps} defaultExpanded />
      </section>

      <section>
        <p className="mb-3 text-[13px] text-muted-foreground">
          Replay mode: use Previous / Next or arrow keys to step through
        </p>
        <AgentTrace steps={steps} replay defaultExpanded />
      </section>

      <section>
        <p className="mb-3 text-[13px] text-muted-foreground">
          Loading state
        </p>
        <AgentTrace steps={[]} loading />
      </section>

      <section>
        <p className="mb-3 text-[13px] text-muted-foreground">
          Empty state
        </p>
        <AgentTrace steps={[]} />
      </section>
    </div>
  )
}
