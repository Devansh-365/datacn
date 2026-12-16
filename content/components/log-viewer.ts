import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "log-viewer",
  name: "Log Viewer",
  description: "Follow live logs, filter by level and search for the line that broke.",
  category: "viewers",
  status: "live",
  wave: 2,
  files: ["registry/datacn/ui/log-viewer.tsx"],
  dependencies: ["@tanstack/react-virtual", "@phosphor-icons/react"],
  registryDependencies: ["button", "input"],
  usage: `import { LogViewer } from "@/components/ui/log-viewer"
import logs from "@/content/fixtures/logs.json"

export function RunLogs() {
  return <LogViewer lines={logs} style={{ height: 400 }} />
}`,
  props: [
    { name: "lines", type: "LogLine[] | string[]", required: true, description: "Structured lines or raw strings with an auto-detected level prefix." },
    { name: "levelFilter", type: "LogLevel[]", description: "Initial visible levels. Default: all four." },
    { name: "searchable", type: "boolean", default: "true", description: "Show the search input." },
    { name: "follow", type: "boolean", default: "true", description: "Auto-scroll when new lines arrive." },
    { name: "maxLines", type: "number", description: "Trim oldest lines beyond this count." },
    { name: "virtualizeThreshold", type: "number", default: "500", description: "Virtualize once line count exceeds this." },
    { name: "defaultWrap", type: "boolean", default: "false", description: "Initial line-wrap state." },
    { name: "loading", type: "boolean", default: "false", description: "Show a loading skeleton that mirrors the viewer layout." },
    { name: "className", type: "string", description: "Extra classes on the root element." },
  ],
  accessibility: [
    "Log body has aria-live=\"polite\" when follow-tail is active, off otherwise.",
    "Level filter buttons use role=\"checkbox\" with aria-checked.",
    "Search input is labeled with aria-label.",
    "Color is never the only level signal: a text badge (DBG/INF/WRN/ERR) accompanies every line.",
  ],
  whenToUse: [
    "Streaming real-time logs from a running actor or build.",
    "Post-run log inspection with level filtering and search.",
  ],
  whenNotToUse: [
    "Structured tabular data. Use Dataset Table.",
    "Event timelines. Use Timeline.",
  ],
  related: ["timeline", "run-status-badge", "json-viewer"],
}
