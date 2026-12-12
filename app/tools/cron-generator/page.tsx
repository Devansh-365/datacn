import type { Metadata } from "next"
import { ToolShell } from "@/components/site/tool-shell"
import { CronGeneratorTool } from "./cron-generator-tool"

export const metadata: Metadata = {
  title: "Cron Expression Generator and Explainer",
  description:
    "Build a cron schedule with dropdowns, see it translated to plain English and check the next five run times. Copy the expression or share the link.",
  alternates: { canonical: "/tools/cron-generator" },
}

export default function Page() {
  return (
    <ToolShell
      slug="cron-generator"
      steps={[
        "Click a field in the expression, then choose Every, At, Range or Step. For weekdays and months, tap the days or months you want.",
        "Watch the plain English description update as you edit. If it says what you intended, the expression is correct.",
        "Check the next five run times to verify the schedule lands on the right days and hours.",
        "Copy the expression from the text field and paste it into your actor, CI job or crontab.",
      ]}
      faqs={[
        {
          q: "What do the five fields represent?",
          a: "Left to right: minute (0-59), hour (0-23), day of month (1-31), month (1-12), day of week (0-6, where 0 is Sunday). The plain English translation names each one so you can double-check.",
        },
        {
          q: "Can I paste an expression I already have?",
          a: "Yes. Type or paste it directly into the expression field at the bottom of the builder. The dropdowns and the plain English output update immediately.",
        },
        {
          q: "Why does '0 9 * * 1-5' run at 9 AM instead of 9 PM?",
          a: "The hour field uses 24-hour time. 9 means 9 AM. For 9 PM use 21.",
        },
        {
          q: "Can I use this component in my own app?",
          a: "Yes. It is the datacn Cron Builder component. Install it with npx shadcn@latest add @datacn/cron-builder.",
        },
      ]}
    >
      <CronGeneratorTool />
    </ToolShell>
  )
}
