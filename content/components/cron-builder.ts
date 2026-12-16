import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "cron-builder",
  name: "Cron Builder",
  description: "Pick a schedule, read it in plain English and check the next five runs.",
  category: "forms",
  status: "live",
  wave: 1,
  files: ["registry/datacn/ui/cron-builder.tsx"],
  dependencies: ["cron-parser", "cronstrue", "@phosphor-icons/react"],
  registryDependencies: ["badge", "input", "skeleton"],
  usage: `import { CronBuilder } from "@/components/ui/cron-builder"

export function SchedulePicker() {
  return (
    <CronBuilder
      value="0 9 * * 1-5"
      onChange={(expr) => console.log(expr)}
    />
  )
}`,
  props: [
    { name: "value", type: "string", default: '"* * * * *"', description: "Cron expression (5-field standard format)." },
    { name: "onChange", type: "(cron: string) => void", description: "Called whenever the expression changes." },
    { name: "showHumanReadable", type: "boolean", default: "true", description: "Show plain English translation of the expression." },
    { name: "showNextRuns", type: "boolean | number", default: "5", description: "Show next N scheduled run times. Pass false to hide." },
    { name: "presets", type: "Array<{ label: string; cron: string }>", description: "Quick-select preset buttons. Defaults to 7 common schedules." },
    { name: "timezone", type: "string", description: "IANA timezone for next-run calculations. Defaults to the user's local timezone." },
    { name: "loading", type: "boolean", default: "false", description: "Show a skeleton placeholder while data is loading." },
    { name: "className", type: "string", description: "Extra classes for the root element." },
  ],
  accessibility: [
    "Each field editor is labeled (Minute, Hour, etc.).",
    "Mode toggle buttons use aria-pressed to communicate the current selection.",
    "The plain English output is in an aria-live region so screen readers announce changes.",
    "Raw expression input links to the description region via aria-describedby.",
    "Invalid expression errors are announced via role=alert.",
  ],
  whenToUse: [
    "Letting users set a schedule for a recurring actor or scraper run.",
    "Any form where someone needs to pick a cron schedule without memorizing the syntax.",
  ],
  whenNotToUse: [
    "Simple interval pickers (every N minutes). A plain number input is clearer than a full cron editor.",
    "Second-level precision (6-field cron). This component handles 5-field standard cron only.",
  ],
  related: ["input-schema-form"],
  tool: "cron-generator",
}
