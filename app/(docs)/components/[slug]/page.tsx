import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ArrowLeftIcon, ArrowRightIcon, ArrowSquareOutIcon } from "@phosphor-icons/react/ssr"
import { components, getComponent } from "@/content/components"
import { getTool } from "@/content/tools"
import { categoryLabels } from "@/content/types"
import { demos } from "@/components/demos"
import { PreviewTabs } from "@/components/site/preview-tabs"
import { InstallCommand } from "@/components/site/install-command"
import { CopyButton } from "@/components/site/copy-button"
import { CodeBlock } from "@/components/site/code-block"
import { highlight } from "@/lib/highlight"
import { agentPrompt } from "@/lib/prompt"
import { AgentName } from "@/components/site/brand-logos"

export function generateStaticParams() {
  return components.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const c = getComponent(slug)
  if (!c) return {}
  return {
    title: `${c.name} component for React and shadcn`,
    description: c.description,
    alternates: { canonical: `/components/${c.slug}` },
  }
}

async function loadFiles(paths: string[]) {
  return Promise.all(
    paths.map(async (p) => {
      try {
        const source = await readFile(join(process.cwd(), p), "utf8")
        return { name: p.split("/").pop()!, source, html: await highlight(source, p.endsWith(".ts") ? "ts" : "tsx") }
      } catch {
        return null
      }
    })
  ).then((files) => files.filter((f) => f !== null))
}

export default async function ComponentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const c = getComponent(slug)
  if (!c) notFound()

  const index = components.indexOf(c)
  const prev = components[index - 1]
  const next = components[index + 1]
  const Demo = demos[c.slug]
  const live = c.status === "live"
  const files = live ? await loadFiles(c.files) : []
  const tool = c.tool ? getTool(c.tool) : undefined
  const related = c.related.map((r) => getComponent(r)).filter((r) => r !== undefined)

  return (
    <article className="max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Link href="/" className="hover:text-foreground">datacn</Link>
        <span>/</span>
        <Link href="/components" className="hover:text-foreground">Components</Link>
        <span>/</span>
        <span className="text-foreground">{c.name}</span>
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[42px] leading-tight">{c.name}</h1>
        {!live && <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">In progress</span>}
      </div>
      <p className="mt-2 text-[17px] text-muted-foreground">{c.description}</p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border px-2.5 py-1 text-muted-foreground">{categoryLabels[c.category]}</span>
        {tool && (
          <Link href={`/tools/${tool.slug}`} className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-brand-text">
            Try it as a free tool <ArrowSquareOutIcon className="size-3" />
          </Link>
        )}
      </div>

      <div className="mt-6">
        {live ? (
          <PreviewTabs preview={<Demo />} files={files} />
        ) : (
          <div className="grid h-56 place-items-center rounded-xl border border-dashed border-border/60 bg-card text-[13px] text-muted-foreground">
            This component is being built. The preview appears here when it ships.
          </div>
        )}
      </div>

      {live && (
        <Section title="Installation">
          <InstallCommand slug={c.slug} />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <CopyButton
              value={agentPrompt(c)}
              label="Copy prompt for your agent"
              event={{ name: "copy_prompt", slug: c.slug }}
              className="h-8 rounded-md border border-border/60 bg-surface px-3 text-[13px] text-foreground hover:border-border hover:bg-surface-raised"
            >
              Copy prompt
            </CopyButton>
            <span className="text-[13px] text-muted-foreground">
              Paste it into <AgentName client="claude-code">Claude Code</AgentName>, <AgentName client="cursor">Cursor</AgentName> or{" "}
              <AgentName client="v0">v0</AgentName>.
            </span>
          </div>
        </Section>
      )}

      {(c.whenToUse.length > 0 || c.whenNotToUse.length > 0) && (
        <Section title="When to use it">
          <div className="grid gap-4 sm:grid-cols-2">
            <List title="Use it for" items={c.whenToUse} tone="text-success" mark="+" />
            <List title="Reach for something else" items={c.whenNotToUse} tone="text-muted-foreground" mark="−" />
          </div>
        </Section>
      )}

      {live && (
        <Section title="Usage">
          <CodeBlock code={c.usage} />
        </Section>
      )}

      {c.props.length > 0 && (
        <Section title="Props">
          <div className="overflow-x-auto rounded-lg border border-border/60">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-border/60 bg-card text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Prop</th>
                  <th scope="col" className="px-3 py-2 font-medium">Type</th>
                  <th scope="col" className="px-3 py-2 font-medium">Default</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {c.props.map((p) => (
                  <tr key={p.name} className="align-top">
                    <td className="px-3 py-2.5">
                      <code className="font-mono text-[12px] text-brand-text">{p.name}{p.required && <span className="text-error">*</span>}</code>
                      {p.description && <p className="mt-0.5 text-[12px] text-muted-foreground">{p.description}</p>}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-block rounded-sm bg-surface-raised px-1.5 py-0.5 font-mono text-[11px] text-foreground">{p.type}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <code className="font-mono text-[12px] text-faint">{p.default ?? "-"}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {c.keyboard && c.keyboard.length > 0 && (
        <Section title="Keyboard">
          <div className="overflow-hidden rounded-xl border">
            {c.keyboard.map((k) => (
              <div key={k.keys} className="flex items-center justify-between gap-4 border-b px-4 py-2.5 text-[13px] last:border-b-0">
                <kbd className="rounded-md border bg-surface-raised px-2 py-0.5 font-mono text-xs">{k.keys}</kbd>
                <span className="text-right text-muted-foreground">{k.action}</span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {c.accessibility && c.accessibility.length > 0 && (
        <Section title="Accessibility">
          <ul className="list-disc space-y-1.5 pl-5 text-[14px] text-muted-foreground marker:text-faint">
            {c.accessibility.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </Section>
      )}

      {related.length > 0 && (
        <Section title="Related">
          <div className="grid gap-3 sm:grid-cols-3">
            {related.map((r) => (
              <Link key={r.slug} href={`/components/${r.slug}`} className="rounded-lg border bg-card p-4 transition-colors hover:border-foreground/15">
                <p className="font-display text-[15px]">{r.name}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{r.description}</p>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <nav aria-label="Pagination" className="mt-14 flex justify-between gap-4 border-t pt-6 text-sm">
        {prev ? (
          <Link href={`/components/${prev.slug}`} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="size-4" /> {prev.name}
          </Link>
        ) : <span />}
        {next && (
          <Link href={`/components/${next.slug}`} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
            {next.name} <ArrowRightIcon className="size-4" />
          </Link>
        )}
      </nav>
    </article>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xl">{title}</h2>
      {children}
    </section>
  )
}

function List({ title, items, tone, mark }: { title: string; items: string[]; tone: string; mark: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="mb-2 text-[13px] font-medium">{title}</p>
      <ul className="space-y-1.5 text-[13px] text-muted-foreground">
        {items.map((i) => (
          <li key={i} className="flex gap-2">
            <span className={tone} aria-hidden>{mark}</span>
            {i}
          </li>
        ))}
      </ul>
    </div>
  )
}
