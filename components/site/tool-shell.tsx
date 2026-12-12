import Link from "next/link"
import { ArrowRightIcon, LockIcon } from "@phosphor-icons/react/ssr"
import { getTool, tools } from "@/content/tools"
import { getComponent } from "@/content/components"
import { InstallCommand } from "./install-command"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

export function ToolShell({
  slug,
  children,
  steps,
  faqs,
}: {
  slug: string
  children: React.ReactNode
  steps: string[]
  faqs: { q: string; a: string }[]
}) {
  const tool = getTool(slug)!
  const component = getComponent(tool.component)!
  const others = tools.filter((t) => t.slug !== slug)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: tool.name,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description: tool.description,
  }
  return (
    <div className="container-page pt-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-2xl text-center">
        <Link href="/tools" className="text-[13px] text-muted-foreground hover:text-foreground">Free tools</Link>
        <h1 className="mt-3 text-[40px] leading-tight md:text-[48px]">{tool.name}</h1>
        <p className="mt-3 text-[17px] text-muted-foreground">{tool.description}</p>
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border bg-surface px-3 py-1 text-xs text-muted-foreground">
          <LockIcon className="size-3" /> Runs in your browser. Nothing is uploaded.
        </p>
      </div>

      <div className="mt-10">{children}</div>

      <div className="mx-auto mt-16 max-w-3xl space-y-16">
        <section className="rounded-xl border bg-card p-6">
          <h2 className="text-xl">Using this in a React app?</h2>
          <p className="mt-1.5 text-[14px] text-muted-foreground">
            This tool is built from the {component.name} component. Install the same component into your shadcn project.
          </p>
          <InstallCommand slug={component.slug} className="mt-4" />
          <Link href={`/components/${component.slug}`} className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-brand-text hover:underline">
            {component.name} docs <ArrowRightIcon className="size-3.5" />
          </Link>
        </section>

        <section>
          <h2 className="text-2xl">How to use the {tool.name.toLowerCase()}</h2>
          <ol className="mt-5 space-y-3">
            {steps.map((s, i) => (
              <li key={s} className="flex gap-3 text-[15px] text-muted-foreground">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft font-mono text-xs text-brand-text">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="mb-4 text-2xl">FAQ</h2>
          <Accordion className="rounded-lg border bg-card px-5">
            {faqs.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="text-[15px]">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        <section>
          <h2 className="mb-4 text-2xl">More free tools</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {others.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`} className="rounded-lg border bg-card p-4 transition-colors hover:border-foreground/15">
                <p className="font-display">{t.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t.description}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
