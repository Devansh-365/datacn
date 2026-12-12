import { ListIcon } from "@phosphor-icons/react/ssr"
import { components } from "@/content/components"
import { DocsSidebar } from "@/components/site/docs-sidebar"

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const items = components.map(({ slug, name, category, status }) => ({ slug, name, category, status }))
  return (
    <div className="container-page grid gap-10 pt-8 md:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="hidden md:block">
        <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto pb-10 pr-2">
          <DocsSidebar items={items} />
        </div>
      </aside>
      <details className="md:hidden rounded-lg border bg-card">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm [&::-webkit-details-marker]:hidden">
          <ListIcon className="size-4" /> Browse docs
        </summary>
        <div className="border-t p-3">
          <DocsSidebar items={items} />
        </div>
      </details>
      <div className="min-w-0 pb-10">{children}</div>
    </div>
  )
}
