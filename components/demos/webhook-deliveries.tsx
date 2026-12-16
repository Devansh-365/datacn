"use client"

import { WebhookDeliveries } from "@/registry/datacn/ui/webhook-deliveries"
import type { WebhookDelivery } from "@/registry/datacn/ui/webhook-deliveries"
import deliveries from "@/content/fixtures/webhook-deliveries.json"

export default function WebhookDeliveriesDemo() {
  return (
    <WebhookDeliveries
      deliveries={deliveries as WebhookDelivery[]}
      onResend={async (delivery) => {
        // Simulate a network round-trip
        await new Promise((resolve) => setTimeout(resolve, 1200))
        console.log("Resent delivery:", delivery.id)
      }}
      onSelect={(delivery) => console.log("Selected delivery:", delivery.id)}
    />
  )
}
