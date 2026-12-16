"use client"

import { ProxyHealth } from "@/registry/datacn/ui/proxy-health"
import fixture from "@/content/fixtures/proxy-health.json"

export default function ProxyHealthDemo() {
  return (
    <div className="p-4 max-w-3xl">
      <ProxyHealth
        summary={fixture.summary}
        groups={fixture.groups}
        bandwidth={fixture.bandwidth}
        deadProxies={fixture.deadProxies}
        successWarnBelow={0.9}
        onRefresh={() => console.log("refresh")}
        onRetire={(ids) => console.log("retire", ids)}
      />
    </div>
  )
}
