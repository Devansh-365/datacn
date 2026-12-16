import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "webhook-deliveries",
  name: "Webhook Deliveries",
  description: "Delivery log for outgoing webhooks with status, retry timeline, duplicate detection and inline payload inspection.",
  category: "tables",
  status: "live",
  wave: 3,
  files: ["registry/datacn/ui/webhook-deliveries.tsx"],
  dependencies: ["@phosphor-icons/react"],
  registryDependencies: [
    "https://ui.getascraper.com/r/json-viewer.json",
    "table",
    "badge",
    "button",
    "sheet",
    "input",
    "skeleton",
    "tooltip",
  ],
  usage: `import { WebhookDeliveries } from "@/components/ui/webhook-deliveries"
import type { WebhookDelivery } from "@/components/ui/webhook-deliveries"

export function DeliveryLog({ deliveries }: { deliveries: WebhookDelivery[] }) {
  return (
    <WebhookDeliveries
      deliveries={deliveries}
      onResend={async (d) => {
        await fetch("/api/webhooks/resend", {
          method: "POST",
          body: JSON.stringify({ id: d.id }),
        })
      }}
    />
  )
}`,
  props: [
    { name: "deliveries", type: "WebhookDelivery[]", required: true, description: "Array of webhook delivery records to display." },
    { name: "onResend", type: "(delivery: WebhookDelivery) => void | Promise<void>", description: "Called when the user clicks Send again. The button shows a spinner while the returned promise resolves." },
    { name: "onSelect", type: "(delivery: WebhookDelivery) => void", description: "Called when a row is clicked, before the detail sheet opens." },
    { name: "loading", type: "boolean", default: "false", description: "Show a skeleton in place of the table while data loads." },
    { name: "emptyMessage", type: "string", default: '"No webhook deliveries yet."', description: "Message shown when the deliveries array is empty." },
    { name: "className", type: "string", description: "Extra classes for the root element." },
  ],
  keyboard: [
    { keys: "Enter / Space", action: "Open the detail sheet for the focused row" },
    { keys: "Tab", action: "Move between rows and interactive controls" },
  ],
  accessibility: [
    "Status badges use icon and text label so color is never the only signal.",
    "Each row has an aria-label including the event name and status.",
    "The detail Sheet has a SheetTitle with the event name.",
    "Resend buttons have descriptive aria-labels.",
    "Search input is labeled.",
    "Status filter buttons use aria-pressed to indicate active state.",
    "Spinning icons respect prefers-reduced-motion.",
  ],
  whenToUse: [
    "Showing a log of outgoing webhook dispatches with retry and failure detail.",
    "Investigating duplicate webhook delivery complaints when idempotency keys are reused.",
    "Giving users a way to resend a failed delivery without leaving the UI.",
  ],
  whenNotToUse: [
    "Incoming webhook event logs. This component shows the delivery side, not the receipt side.",
    "High-volume streams with thousands of rows per page. Add server-side pagination before the table.",
  ],
  related: ["runs-table", "log-viewer", "json-viewer"],
}
