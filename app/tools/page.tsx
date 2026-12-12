import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRightIcon } from "@phosphor-icons/react/ssr"
import { isToolLive, tools } from "@/content/tools"

export const metadata: Metadata = {
  title: "Free data tools",
  description: "Free browser based tools for JSON, CSV and cron: viewer, compare, converter and generator. Nothing is uploaded.",
  alternates: { canonical: "/tools" },
}

export default function ToolsPage() {
  return (
    <div className="container-page pt-16">
      <div className="max-w-2xl">
        <h1 className="text-[42px] leading-tight">Free data tools</h1>
        <p className="mt-3 text-[17px] text-muted-foreground">
          Built from datacn components. Everything runs in your browser and nothing is uploaded.
        </p>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t) => (
          <Link key={t.slug} href={`/tools/${t.slug}`} className="group rounded-lg border bg-card p-5 transition-colors hover:border-foreground/15">
            <div className="flex items-center gap-2">
              <h2 className="text-lg">{t.name}</h2>
              {!isToolLive(t) && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">Soon</span>}
              <ArrowRightIcon className="ml-auto size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{t.description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
