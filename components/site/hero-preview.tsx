import { ClockIcon, DatabaseIcon, ListDashesIcon, PulseIcon } from "@phosphor-icons/react/ssr"
import { demos } from "@/components/demos"
import { CardPreview } from "./card-preview"

export function HeroPreview() {
  const JsonDemo = demos["json-viewer"]
  return (
    <div className="relative">
      {/* Floating, cropped previews on wide screens */}
      <div aria-hidden className="pointer-events-none absolute -left-6 top-16 hidden w-64 -rotate-3 overflow-hidden rounded-lg border bg-card opacity-60 shadow-raised xl:block">
        <CardPreview slug="dataset-diff" />
      </div>
      <div aria-hidden className="pointer-events-none absolute -right-6 top-28 hidden w-64 rotate-3 overflow-hidden rounded-lg border bg-card opacity-60 shadow-raised xl:block">
        <CardPreview slug="credit-meter" />
      </div>

      <div className="relative mx-auto max-w-(--container-content) overflow-hidden rounded-xl border bg-card shadow-raised">
        <div className="flex h-10 items-center gap-2 border-b px-4">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="ml-3 font-mono text-xs text-muted-foreground">runs / a8f3k2 / output</span>
        </div>
        <div className="grid md:grid-cols-[190px_1fr]">
          <aside className="hidden border-r p-3 md:block">
            {[
              [PulseIcon, "Overview", false],
              [ListDashesIcon, "Runs", true],
              [DatabaseIcon, "Datasets", false],
              [ClockIcon, "Schedules", false],
            ].map(([Icon, label, active]) => {
              const I = Icon as typeof PulseIcon
              return (
                <div
                  key={label as string}
                  className={`mb-0.5 flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] ${active ? "bg-brand-soft text-brand-text" : "text-muted-foreground"}`}
                >
                  <I className="size-3.5" />
                  {label as string}
                </div>
              )
            })}
          </aside>
          <div className="min-h-[380px] p-4 text-left">
            <JsonDemo />
          </div>
        </div>
      </div>
    </div>
  )
}
