import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "alert-rules",
  name: "Alert Rules",
  description:
    "Build alert rules with conditions, channels, cooldown, and mute controls. Emits a serializable rules object so your backend handles the sending.",
  category: "monitoring",
  status: "live",
  wave: 3,
  files: ["registry/datacn/ui/alert-rules.tsx"],
  dependencies: ["@phosphor-icons/react"],
  registryDependencies: ["badge", "button", "checkbox", "input", "label", "select", "sheet", "skeleton", "switch"],
  usage: `import { AlertRules } from "@/components/ui/alert-rules"
import type { AlertRule } from "@/components/ui/alert-rules"
import { useState } from "react"

export function AlertSettings() {
  const [rules, setRules] = useState<AlertRule[]>([])

  return (
    <AlertRules
      value={rules}
      onChange={setRules}
      fields={["price", "title", "url", "image"]}
      scrapers={[
        { id: "s1", name: "Product scraper" },
        { id: "s2", name: "Review scraper" },
      ]}
      onTest={(rule) => console.log("Test alert for", rule.name)}
    />
  )
}`,
  props: [
    {
      name: "value",
      type: "AlertRule[]",
      description: "Controlled rules array.",
    },
    {
      name: "defaultValue",
      type: "AlertRule[]",
      description: "Uncontrolled initial rules.",
    },
    {
      name: "onChange",
      type: "(rules: AlertRule[]) => void",
      description: "Called whenever the rules array changes.",
    },
    {
      name: "fields",
      type: "string[]",
      default: "[]",
      description: "Available field names for the field fill rate condition.",
    },
    {
      name: "scrapers",
      type: "Scraper[]",
      default: "[]",
      description: "Available scrapers for scope selection.",
    },
    {
      name: "channels",
      type: "AlertChannelKind[]",
      default: '["slack","discord","telegram","email","webhook"]',
      description: "Which channel kinds to show in the editor.",
    },
    {
      name: "onTest",
      type: "(rule: AlertRule) => void",
      description: 'Renders a "Send test" button in the editor and calls this handler.',
    },
    {
      name: "readOnly",
      type: "boolean",
      default: "false",
      description: "Hides add, edit, and delete controls.",
    },
    {
      name: "loading",
      type: "boolean",
      default: "false",
      description: "Renders the skeleton placeholder instead of the rule list.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  accessibility: [
    "Each rule card has a heading with the rule name.",
    "The enabled toggle uses a Switch with an accessible label including the rule name.",
    "The rule editor uses fieldsets with legends for each section.",
    "All form inputs have associated labels and aria-invalid on validation failure.",
    "Validation errors are announced with role=alert.",
    "Channel toggles use aria-pressed to communicate active state.",
    "The scope section uses a group role with aria-label.",
    "The Sheet (drawer) manages focus correctly on open and close.",
  ],
  whenToUse: [
    "Letting users set up monitoring alerts for their scraper runs.",
    "Building a notification settings page inside a scraper dashboard.",
    "Any form where users configure conditions and delivery channels for automated alerts.",
  ],
  whenNotToUse: [
    "When you need to send alerts from the browser. This component is UI only.",
    "Complex rule trees with AND/OR logic. This handles one condition per rule.",
  ],
  related: ["cron-builder", "runs-table"],
}
