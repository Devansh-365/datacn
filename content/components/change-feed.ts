import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "change-feed",
  name: "Change Feed",
  description:
    "Monitor mode output for buyers: new items, removed items, and field-level changes across scraper runs, with old and new values and direction indicators.",
  category: "monitoring",
  status: "live",
  wave: 3,
  files: ["registry/datacn/ui/change-feed.tsx"],
  dependencies: ["@tanstack/react-virtual", "@phosphor-icons/react"],
  registryDependencies: [
    "button",
    "input",
    "skeleton",
    "https://ui.getascraper.com/r/monitoring.json",
  ],
  usage: `import { ChangeFeed } from "@/components/ui/change-feed"
import { detectChanges } from "@/lib/monitoring"

const events = detectChanges(previousItems, currentItems, "url")

export function PriceMonitor() {
  return (
    <ChangeFeed
      events={events}
      keyField="url"
      fields={{
        price: { label: "Price", format: (v) => \`$\${v}\` },
        stock: { label: "Stock" },
      }}
    />
  )
}`,
  props: [
    {
      name: "events",
      type: "ChangeEvent[]",
      required: true,
      description:
        "Change events to display. Use detectChanges() from monitoring.ts to build these from two item arrays.",
    },
    {
      name: "keyField",
      type: "string",
      required: true,
      description: "Name of the field that identifies each item, shown in the first column.",
    },
    {
      name: "typeFilter",
      type: "ChangeType[]",
      description:
        "Restrict the type filter toggle to these change types on first render. Default: all three types visible.",
    },
    {
      name: "fields",
      type: "Record<string, FieldFormatter>",
      description:
        "Which fields to surface in the field-level diff, plus optional display configuration per field. When omitted, all changed fields are shown.",
    },
    {
      name: "searchable",
      type: "boolean",
      default: "true",
      description: "Show a search bar across item keys and field values.",
    },
    {
      name: "virtualizeThreshold",
      type: "number",
      default: "200",
      description: "Switch to virtual rendering when the filtered list exceeds this count.",
    },
    {
      name: "onEventClick",
      type: "(event: ChangeEvent) => void",
      description: "Called when any event row is clicked.",
    },
    {
      name: "loading",
      type: "boolean",
      default: "false",
      description: "Render the skeleton placeholder instead of the feed.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  keyboard: [
    { keys: "Enter / Space", action: "Activate an event row when onEventClick is set" },
  ],
  accessibility: [
    "Change type uses icon plus text label (Added, Removed, Changed), never color alone.",
    "Numeric field changes show an ArrowUp or ArrowDown icon plus a percentage, so direction is readable without color vision.",
    "The event count updates in an aria-live region when filters or search change.",
    "Filter toggles expose aria-checked so screen readers announce their state.",
    "Interactive rows are keyboard-reachable and announce their type and item key via aria-label.",
    "The skeleton has aria-busy=true and an aria-label while content loads.",
  ],
  whenToUse: [
    "You run a scraper on a schedule and buyers want to see only what changed since the last run.",
    "You monitor prices or stock levels and need to surface which items dropped in price or came back in stock.",
    "You want to give a non-technical user a readable changelog rather than a raw JSON diff.",
  ],
  whenNotToUse: [
    "You need to compare two specific JSON snapshots field by field. Use Dataset Diff for that.",
    "You are displaying a full dataset result without change context. Use Dataset Table for that.",
  ],
  related: ["dataset-diff", "dataset-table", "runs-table"],
}
