import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "proxy-health",
  name: "Proxy Health",
  description:
    "Monitor a proxy pool: alive vs dead counts, per-group success rates, latency, block and captcha rates, bandwidth budget, and dead proxy retirement.",
  category: "monitoring",
  status: "live",
  wave: 3,
  files: ["registry/datacn/ui/proxy-health.tsx"],
  dependencies: ["@phosphor-icons/react"],
  registryDependencies: [
    "table",
    "badge",
    "skeleton",
    "https://ui.getascraper.com/r/credit-meter.json",
  ],
  usage: `import { ProxyHealth } from "@/components/ui/proxy-health"

<ProxyHealth
  summary={{ total: 120, alive: 98, dead: 14, coolingDown: 8, successRate: 0.91 }}
  groups={[
    {
      name: "us-east",
      alive: 28,
      total: 30,
      successRate: 0.97,
      medianLatencyMs: 420,
      blockRate: 0.02,
      captchaRate: 0.01,
      bandwidthGb: 12.4,
    },
  ]}
  bandwidth={{ usedGb: 35.7, budgetGb: 100 }}
  onRefresh={() => refetch()}
/>`,
  props: [
    {
      name: "summary",
      type: "ProxySummary",
      required: true,
      description:
        "Pool-level counts: total, alive, dead, coolingDown, and successRate (0–1).",
    },
    {
      name: "groups",
      type: "ProxyGroup[]",
      required: true,
      description:
        "Per-group breakdown. Each entry has name, alive/total counts, successRate, medianLatencyMs, blockRate, captchaRate, and bandwidthGb.",
    },
    {
      name: "bandwidth",
      type: "{ usedGb: number; budgetGb: number }",
      description:
        "When provided, renders a CreditMeter showing bandwidth used vs budget.",
    },
    {
      name: "deadProxies",
      type: "DeadProxy[]",
      description:
        "Confirmed-dead proxies with id, lastError, and lastSeen. Shown in a collapsible list capped with a show-more button.",
    },
    {
      name: "successWarnBelow",
      type: "number",
      default: "0.9",
      description:
        "Success rate fraction below which a group row is flagged with a warning icon and label.",
    },
    {
      name: "onRetire",
      type: "(proxyIds: string[]) => void",
      description:
        "Called with the IDs of dead proxies the user has selected for retirement.",
    },
    {
      name: "onRefresh",
      type: "() => void",
      description: "Called when the user clicks the Refresh button in the header.",
    },
    {
      name: "loading",
      type: "boolean",
      default: "false",
      description: "Renders ProxyHealthSkeleton while data loads.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes on the root element.",
    },
  ],
  accessibility: [
    "Every success rate bar uses role=\"meter\" with aria-valuenow, aria-valuemin, aria-valuemax, and aria-valuetext.",
    "Warning groups are flagged with a Warning icon plus the text label \"Weak\" — color is never the sole signal.",
    "The dead proxy collapsible header carries aria-expanded and aria-controls.",
    "Each dead proxy checkbox has an aria-label naming the proxy ID.",
    "All interactive controls have visible focus rings via focus-visible:ring-2.",
  ],
  whenToUse: [
    "Teams running their own proxy pools who need a live health dashboard.",
    "Surfacing which regions are degraded, banned, or over capacity.",
    "Letting operators retire confirmed-dead proxies in one action.",
  ],
  whenNotToUse: [
    "Single-proxy setups with no grouping. Use a simpler status badge instead.",
    "Situations where proxy data is not available pre-computed. This component does not fetch or test proxies itself.",
  ],
  related: ["credit-meter", "field-health", "run-status-badge"],
}
