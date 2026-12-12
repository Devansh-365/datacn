import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

const faqs = [
  {
    q: "What is datacn?",
    a: "A set of React components for apps that show scraped or pipeline data: run output, diffs, tables, exports, schedules and logs. You add them with the shadcn CLI, and the code goes straight into your project.",
  },
  {
    q: "How do I add a component?",
    a: "In a project that already uses shadcn/ui, run npx shadcn@latest add @datacn/json-viewer. The CLI copies the file into components/ui and installs what it needs.",
  },
  {
    q: "Will it fit my existing shadcn app?",
    a: "Yes. The components use the same Button, Input and Tabs your app already has, and they pick up your theme colors, so they look like the rest of your UI.",
  },
  {
    q: "Is it free?",
    a: "Yes. Everything is MIT licensed, so you can use it in client work and commercial products.",
  },
  {
    q: "Can my coding agent install it?",
    a: "Yes. Copy the prompt from any component page and paste it into Claude Code, Cursor or v0. Agents can also read ui.getascraper.com/llms.txt to see every component.",
  },
  {
    q: "Does it only work with Apify?",
    a: "The components take plain JSON, so output from Crawlee, Firecrawl or your own pipeline works too. An Apify adapter that maps run and dataset output onto the props is being built now.",
  },
]

export function Faq() {
  return (
    <Accordion className="rounded-lg border bg-card px-5">
      {faqs.map((f) => (
        <AccordionItem key={f.q} value={f.q}>
          <AccordionTrigger className="text-[15px]">{f.q}</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}
