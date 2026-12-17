import { cn } from "@/lib/utils"

/** Static, lightweight mock previews for catalog cards. Real demos live on detail pages. */
export function CardPreview({ slug }: { slug: string }) {
  switch (slug) {
    case "json-viewer":
      return (
        <Mono>
          <Line>{"{"}</Line>
          <Line i={1}><K>run_id</K>: <S>&quot;a8f3k2&quot;</S>,</Line>
          <Line i={1}><K>status</K>: <S>&quot;SUCCEEDED&quot;</S>,</Line>
          <Line i={1}><K>items</K>: <N>1284</N>,</Line>
          <Line i={1}><K>proxy</K>: <B>true</B>,</Line>
          <Line i={1}><K>stats</K>: {"{ "}<span className="text-muted-foreground">3 keys</span>{" }"}</Line>
          <Line>{"}"}</Line>
        </Mono>
      )
    case "dataset-diff":
      return (
        <Mono>
          <Line><span className="text-muted-foreground">  </span><K>title</K>: <S>&quot;Desk lamp&quot;</S></Line>
          <div className="-mx-3 bg-error/10 px-3 text-error">- price: 49.00</div>
          <div className="-mx-3 bg-success/10 px-3 text-success">+ price: 44.10</div>
          <Line><span className="text-muted-foreground">  </span><K>stock</K>: <N>12</N></Line>
          <div className="-mx-3 bg-warning/10 px-3 text-warning">~ rating: 4.2 to 4.4</div>
        </Mono>
      )
    case "dataset-table":
      return (
        <div aria-hidden className="p-3 text-[10px]">
          <div className="grid grid-cols-[2fr_1fr_0.6fr] gap-x-2 border-b pb-1 text-[9px] text-muted-foreground">
            <span>Title</span>
            <span className="text-right">
              Price <span className="text-brand-text">↑</span>
            </span>
            <span className="text-right">Stock</span>
          </div>
          <div className="font-mono">
            {[
              ["Ceramic desk lamp", "$44.10", "12"],
              ["USB-C Hub 7-port",  "$28.99", "47"],
              ["Mesh office chair", "$189.00", "3"],
            ].map(([title, price, stock], i) => (
              <div key={i} className="grid grid-cols-[2fr_1fr_0.6fr] gap-x-2 border-b border-foreground/5 py-1 items-center last:border-0">
                <span className="truncate">{title}</span>
                <span className="text-right tabular-nums">{price}</span>
                <span className="text-right tabular-nums text-muted-foreground">{stock}</span>
              </div>
            ))}
          </div>
        </div>
      )
    case "runs-table":
      return (
        <div aria-hidden className="p-3 text-[9.5px]">
          <div className="grid grid-cols-[1.5fr_1fr_0.8fr_0.9fr] gap-x-2 border-b pb-1 text-[9px] text-muted-foreground">
            <span>Run</span>
            <span>Status</span>
            <span className="text-right">Items</span>
            <span className="text-right">Cost</span>
          </div>
          <div className="font-mono">
            {[
              ["a8f3k2", "ok",     "1,284", "$0.082"],
              ["b2d9m1", "ok",     "391",   "$0.031"],
              ["c7x1p4", "failed", "0",     "$0.004"],
            ].map(([id, status, items, cost], i) => (
              <div key={i} className="grid grid-cols-[1.5fr_1fr_0.8fr_0.9fr] gap-x-2 border-b border-foreground/5 py-1 items-center last:border-0">
                <span className="text-muted-foreground">{id}</span>
                <span className={cn(
                  "w-fit rounded-full px-1.5 py-0.5 text-[8px] leading-tight",
                  status === "failed" ? "bg-error/15 text-error" : "bg-success/15 text-success"
                )}>{status}</span>
                <span className="text-right tabular-nums">{items}</span>
                <span className="text-right tabular-nums">{cost}</span>
              </div>
            ))}
          </div>
        </div>
      )
    case "cost-breakdown":
      return (
        <div aria-hidden className="p-3 text-[10px] space-y-1.5">
          <div className="grid grid-cols-[2fr_1fr_0.9fr] gap-x-2 border-b pb-1 text-[9px] text-muted-foreground">
            <span>Item</span>
            <span>Share</span>
            <span className="text-right">Cost</span>
          </div>
          {[
            ["Compute units", 71, "$0.058"],
            ["Proxy",         23, "$0.019"],
            ["Storage",        6, "$0.005"],
          ].map(([label, pct, cost], i) => (
            <div key={i} className="grid grid-cols-[2fr_1fr_0.9fr] gap-x-2 items-center">
              <span className="font-mono truncate">{label as string}</span>
              <div className="h-1 rounded-full bg-surface-raised overflow-hidden">
                <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-right font-mono tabular-nums">{cost as string}</span>
            </div>
          ))}
          <div className="grid grid-cols-[2fr_1fr_0.9fr] gap-x-2 border-t pt-1.5 font-semibold">
            <span>Total</span>
            <span />
            <span className="text-right font-mono tabular-nums">$0.082</span>
          </div>
        </div>
      )
    case "export-menu":
      return (
        <div aria-hidden className="p-3 space-y-1">
          <div className="flex w-fit items-center gap-1 rounded-md border bg-surface-raised px-2 py-0.5 text-[10px] font-medium">
            <span>Export</span>
            <span className="text-[9px] text-muted-foreground">&#9662;</span>
          </div>
          <div className="rounded-md border bg-card overflow-hidden text-[10px]">
            {[
              ["CSV",   ".csv"],
              ["JSON",  ".json"],
              ["JSONL", ".jsonl"],
              ["Excel", ".xlsx"],
            ].map(([label, ext], i) => (
              <div
                key={i}
                className={cn(
                  "flex items-center justify-between gap-3 px-2.5 py-1",
                  i > 0 ? "border-t border-foreground/5" : "",
                  i === 0 ? "bg-brand-soft" : ""
                )}
              >
                <span className={cn("font-medium", i === 0 ? "text-brand-text" : "")}>{label}</span>
                <span className="font-mono text-[9px] text-faint">{ext}</span>
              </div>
            ))}
          </div>
        </div>
      )
    case "cron-builder":
      return (
        <div className="space-y-2.5 p-3">
          <div className="flex gap-1.5 font-mono text-[11px]">
            {["0", "9", "*", "*", "1-5"].map((p, i) => (
              <span key={i} className="rounded-md border bg-surface-raised px-2 py-1">{p}</span>
            ))}
          </div>
          <p className="text-[11px] text-brand-text">Every weekday at 9:00 AM</p>
          <div className="space-y-1 text-[10px] text-muted-foreground">
            <p>Mon, 09:00</p>
            <p>Tue, 09:00</p>
          </div>
        </div>
      )
    case "input-schema-form":
      return (
        <div aria-hidden className="p-3 space-y-2 text-[10px]">
          <div className="space-y-0.5">
            <p className="text-muted-foreground">Start URL</p>
            <div className="rounded border bg-surface-raised px-2 py-1 font-mono text-[9px] truncate">
              https://craftmarket.shop/s?q=desk+lamps
            </div>
          </div>
          <div className="space-y-0.5">
            <p className="text-muted-foreground">Max pages</p>
            <div className="rounded border bg-surface-raised px-2 py-1 font-mono text-[9px] w-16">
              100
            </div>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-muted-foreground">Use proxy</p>
            <div className="flex items-center rounded-full bg-brand pl-1 pr-2 py-0.5 gap-1">
              <span className="size-2.5 rounded-full bg-white" />
              <span className="text-[8px] font-semibold text-white">ON</span>
            </div>
          </div>
        </div>
      )
    case "url-list-input":
      return (
        <div aria-hidden className="p-3 space-y-1 text-[10px]">
          {[
            { url: "craftmarket.shop/p/lamp-2041",  host: "craftmarket.shop", flag: null },
            { url: "riverstore.co/collections/lamps", host: "riverstore.co", flag: null },
            { url: "craftmarket.shop/p/lamp-2041",  host: "craftmarket.shop", flag: "dup" },
            { url: "not-a-valid-url",                host: null,          flag: "invalid" },
          ].map(({ url, host, flag }, i) => (
            <div
              key={i}
              className={cn(
                "flex items-center gap-1 rounded border px-2 py-1 font-mono text-[8.5px]",
                flag ? "border-error/40 bg-error/5" : "bg-surface-raised"
              )}
            >
              <span className="truncate flex-1 text-muted-foreground">{url}</span>
              {host && (
                <span className="shrink-0 rounded bg-muted border border-foreground/10 px-1 text-[7.5px] text-muted-foreground">
                  {host}
                </span>
              )}
              {flag && (
                <span className={cn(
                  "shrink-0 rounded px-1 text-[7.5px]",
                  flag === "dup" ? "bg-warning/15 text-warning" : "bg-error/15 text-error"
                )}>
                  {flag}
                </span>
              )}
            </div>
          ))}
        </div>
      )
    case "timeline":
      return (
        <div className="space-y-2.5 p-3">
          {[
            ["bg-success", "Run started"],
            ["bg-success", "1,284 items pushed"],
            ["bg-warning", "12 requests retried"],
            ["bg-brand animate-pulse", "Exporting dataset"],
          ].map(([dot, t], i) => (
            <div key={i} className="flex items-center gap-2 text-[10px]">
              <span className={cn("size-2 rounded-full", dot)} />
              <span>{t}</span>
            </div>
          ))}
        </div>
      )
    case "log-viewer":
      return (
        <Mono>
          <Line><span className="text-info">INFO</span>  Crawler started</Line>
          <Line><span className="text-info">INFO</span>  Enqueued 240 URLs</Line>
          <Line><span className="text-warning">WARN</span>  Retry 1/3 /p/218</Line>
          <Line><span className="text-error">ERROR</span> 403 on /p/221</Line>
          <Line><span className="text-info">INFO</span>  Pushed 50 items</Line>
        </Mono>
      )
    case "crawl-progress":
    case "credit-meter":
      return (
        <div className="space-y-3 p-3 text-[10px]">
          <div className="flex justify-between text-muted-foreground">
            <span>{slug === "credit-meter" ? "Credits" : "Handled"}</span>
            <span>{slug === "credit-meter" ? "$7.20 / $10" : "842 / 1,200"}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-raised">
            <div className={cn("h-full rounded-full", slug === "credit-meter" ? "w-[72%] bg-warning" : "w-[70%] bg-brand")} />
          </div>
          {slug === "crawl-progress" && (
            <div className="grid grid-cols-3 gap-2">
              {[["Queued", "358"], ["Failed", "4"], ["Rate", "96/min"]].map(([k, v]) => (
                <div key={k}>
                  <p className="text-muted-foreground">{k}</p>
                  <p className="font-medium">{v}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )
    case "run-status-badge":
      return (
        <div className="flex flex-wrap gap-1.5 p-3 text-[10px]">
          {[
            ["bg-brand-soft text-brand-text", "Running"],
            ["bg-success/15 text-success", "Succeeded"],
            ["bg-error/15 text-error", "Failed"],
            ["bg-warning/15 text-warning", "Timed out"],
            ["bg-muted text-muted-foreground", "Aborted"],
          ].map(([c, t]) => (
            <span key={t} className={cn("rounded-full px-2 py-0.5", c)}>{t}</span>
          ))}
        </div>
      )
    case "source-vs-extracted":
      return (
        <div aria-hidden className="grid grid-cols-[1.1fr_1fr] gap-2 p-3 text-[10px]">
          {/* Left: browser-like page mockup */}
          <div className="rounded-md border bg-surface-raised overflow-hidden">
            <div className="bg-muted border-b px-2 py-0.5 text-[7.5px] text-muted-foreground font-mono truncate">
              craftmarket.shop/p/2041
            </div>
            <div className="p-1.5 space-y-1">
              <div className="h-2 w-5/6 rounded-full bg-foreground/20" />
              <div className="h-1.5 w-3/4 rounded-full bg-foreground/10" />
              <div className="rounded bg-brand-soft px-1 py-0.5 text-brand-text text-[8.5px] font-mono ring-1 ring-brand/30">
                $44.10
              </div>
              <div className="h-1.5 w-2/3 rounded-full bg-foreground/10" />
            </div>
          </div>
          {/* Right: extracted fields */}
          <div className="font-mono space-y-1.5">
            <div className="text-[8px] text-muted-foreground pb-0.5 border-b">Extracted</div>
            <div className="space-y-0.5">
              <span className="text-[7.5px] text-muted-foreground block">title</span>
              <span className="text-[9px] truncate block">Ceramic lamp</span>
            </div>
            <div className="rounded bg-brand-soft px-1 py-0.5 ring-1 ring-brand/30 space-y-0.5">
              <span className="text-[7.5px] text-muted-foreground block">price</span>
              <span className="text-[9px] text-brand-text font-semibold block">$44.10</span>
            </div>
            <div className="space-y-0.5">
              <span className="text-[7.5px] text-muted-foreground block">stock</span>
              <span className="text-[9px] block">12</span>
            </div>
          </div>
        </div>
      )
    case "field-health":
      return (
        <div aria-hidden className="space-y-1.5 p-3 text-[10px]">
          <div className="grid grid-cols-[1fr_1.4fr_0.7fr] gap-x-2 border-b pb-1 text-[9px] text-muted-foreground">
            <span>Field</span>
            <span>Fill rate</span>
            <span className="text-right">Usual</span>
          </div>
          {[
            ["title", 100, "100%", false],
            ["price", 9, "98%", true],
            ["rating", 96, "95%", false],
            ["stock", 88, "90%", false],
          ].map(([field, pct, usual, drop]) => (
            <div key={field as string} className="grid grid-cols-[1fr_1.4fr_0.7fr] items-center gap-x-2">
              <span className="truncate font-mono">{field as string}</span>
              <div className="flex items-center gap-1.5">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-raised">
                  <div
                    className={cn("h-full rounded-full", drop ? "bg-warning" : "bg-brand")}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className={cn("w-7 text-right font-mono tabular-nums", drop && "text-warning")}>{pct as number}%</span>
              </div>
              <span className="text-right font-mono tabular-nums text-muted-foreground">
                {drop ? <span className="rounded bg-warning/15 px-1 text-[8px] text-warning">drop</span> : usual as string}
              </span>
            </div>
          ))}
        </div>
      )
    case "change-feed":
      return (
        <div aria-hidden className="space-y-1 p-3 text-[10px]">
          {[
            ["+", "New", "Walnut desk lamp", "bg-success/15 text-success", null],
            ["−", "Removed", "Brass floor lamp", "bg-error/15 text-error", null],
            ["~", "Changed", "Oak side table", "bg-warning/15 text-warning", "price $49.00 to $44.10 ↓"],
            ["~", "Changed", "Linen shade", "bg-warning/15 text-warning", "stock 3 to 18 ↑"],
          ].map(([sym, label, title, tone, detail], i) => (
            <div key={i} className="flex items-start gap-1.5 border-b border-foreground/5 pb-1 last:border-0">
              <span className={cn("shrink-0 rounded px-1 font-mono text-[8.5px] leading-tight", tone)}>
                {sym} {label}
              </span>
              <span className="min-w-0">
                <span className="block truncate">{title}</span>
                {detail && <span className="block truncate font-mono text-[8.5px] text-muted-foreground">{detail}</span>}
              </span>
            </div>
          ))}
        </div>
      )
    case "alert-rules":
      return (
        <div aria-hidden className="space-y-2 p-3 text-[10px]">
          <div className="flex items-center justify-between">
            <span className="font-medium">Run failures spike</span>
            <span className="flex items-center gap-1 rounded-full bg-brand pl-1 pr-2 py-0.5">
              <span className="size-2.5 rounded-full bg-white" />
              <span className="text-[8px] font-semibold text-white">ON</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1 font-mono text-[9px]">
            <span className="text-muted-foreground">when</span>
            {["failure rate", ">", "5%"].map((t) => (
              <span key={t} className="rounded border bg-surface-raised px-1.5 py-0.5">{t}</span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1 text-[9px]">
            <span className="font-mono text-muted-foreground">notify</span>
            {["Email", "Webhook"].map((t) => (
              <span key={t} className="rounded-full bg-brand-soft px-1.5 py-0.5 text-brand-text">{t}</span>
            ))}
          </div>
          <p className="text-[9px] text-muted-foreground">Cooldown 30 min · Muted until 09:00</p>
        </div>
      )
    case "webhook-deliveries":
      return (
        <div aria-hidden className="p-3 text-[9.5px]">
          <div className="grid grid-cols-[1.6fr_1fr_0.7fr] gap-x-2 border-b pb-1 text-[9px] text-muted-foreground">
            <span>Event</span>
            <span>Status</span>
            <span className="text-right">Time</span>
          </div>
          <div className="font-mono">
            {[
              ["run.succeeded", "200 OK", "ok", "120ms"],
              ["run.failed", "500 retry 2/5", "fail", "3.0s"],
              ["dataset.ready", "200 OK", "ok", "98ms"],
              ["run.succeeded", "duplicate", "dup", "n/a"],
            ].map(([event, status, tone, time], i) => (
              <div key={i} className="grid grid-cols-[1.6fr_1fr_0.7fr] items-center gap-x-2 border-b border-foreground/5 py-1 last:border-0">
                <span className="truncate">{event}</span>
                <span
                  className={cn(
                    "w-fit truncate rounded-full px-1.5 py-0.5 text-[8px] leading-tight",
                    tone === "ok" && "bg-success/15 text-success",
                    tone === "fail" && "bg-error/15 text-error",
                    tone === "dup" && "bg-warning/15 text-warning"
                  )}
                >
                  {status}
                </span>
                <span className="text-right tabular-nums text-muted-foreground">{time}</span>
              </div>
            ))}
          </div>
        </div>
      )
    case "proxy-health":
      return (
        <div aria-hidden className="space-y-2 p-3 text-[10px]">
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Alive", "182", "text-success"],
              ["Dead", "14", "text-error"],
              ["Blocked", "3.2%", "text-warning"],
            ].map(([k, v, tone]) => (
              <div key={k}>
                <p className="text-muted-foreground">{k}</p>
                <p className={cn("font-mono font-medium tabular-nums", tone)}>{v}</p>
              </div>
            ))}
          </div>
          {[
            ["Residential", 97, "410ms"],
            ["Datacenter", 81, "180ms"],
          ].map(([group, pct, latency]) => (
            <div key={group as string} className="space-y-0.5">
              <div className="flex justify-between text-[9px]">
                <span>{group as string}</span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {pct as number}% ok · {latency as string}
                </span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-surface-raised">
                <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      )
    case "results-map":
      return (
        <div aria-hidden className="relative h-full min-h-32 overflow-hidden bg-surface-raised">
          <svg className="absolute inset-0 size-full text-foreground/[0.06]">
            <defs>
              <pattern id="card-map-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M28 0H0V28" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#card-map-grid)" />
          </svg>
          <svg className="absolute inset-0 size-full text-foreground/15" preserveAspectRatio="none" viewBox="0 0 200 120">
            <path d="M0 78 C40 70 60 92 100 80 S160 50 200 62" fill="none" stroke="currentColor" strokeWidth="3" />
            <path d="M70 0 C76 40 62 80 84 120" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
          {[
            ["left-[18%] top-[22%]", "48", "size-7"],
            ["left-[56%] top-[42%]", "12", "size-6"],
            ["left-[34%] top-[60%]", "5", "size-5"],
          ].map(([pos, n, size]) => (
            <span
              key={n}
              className={cn(
                "absolute flex items-center justify-center rounded-full bg-brand font-mono text-[9px] font-semibold text-white ring-4 ring-brand/25",
                pos,
                size
              )}
            >
              {n}
            </span>
          ))}
          {["left-[76%] top-[24%]", "left-[82%] top-[56%]", "left-[12%] top-[70%]"].map((pos) => (
            <span key={pos} className={cn("absolute size-2 rounded-full bg-brand ring-2 ring-card", pos)} />
          ))}
          <span className="absolute right-2 bottom-2 rounded-md border bg-card px-1.5 py-0.5 text-[9px] text-muted-foreground">
            List view
          </span>
        </div>
      )
    case "agent-trace":
      return (
        <div aria-hidden className="space-y-1 p-3 font-mono text-[9.5px]">
          {[
            [0, "page", "open listing", "1.2s", "ok"],
            [1, "model", "plan next step", "2.1s · 1,204 tok", "ok"],
            [1, "tool", "click_next_page", "0.4s", "ok"],
            [1, "extract", "11 of 12 fields", "1 missing", "warn"],
            [0, "tool", "push_items", "running", "run"],
          ].map(([depth, kind, label, meta, state], i) => (
            <div key={i} className="flex items-center gap-1.5" style={{ paddingLeft: (depth as number) * 12 }}>
              <span
                className={cn(
                  "shrink-0 rounded px-1 text-[8px] leading-tight",
                  state === "ok" && "bg-success/15 text-success",
                  state === "warn" && "bg-warning/15 text-warning",
                  state === "run" && "bg-brand-soft text-brand-text"
                )}
              >
                {kind as string}
              </span>
              <span className="truncate">{label as string}</span>
              <span className="ml-auto shrink-0 text-[8.5px] text-muted-foreground">{meta as string}</span>
            </div>
          ))}
        </div>
      )
    default:
      return null
  }
}

function Mono({ children }: { children: React.ReactNode }) {
  return <div className="p-3 font-mono text-[10.5px] leading-[1.7]">{children}</div>
}
function Line({ children, i = 0 }: { children: React.ReactNode; i?: number }) {
  return <div style={{ paddingLeft: i * 12 }} className="truncate">{children}</div>
}
const K = ({ children }: { children: React.ReactNode }) => <span className="text-json-key">{children}</span>
const S = ({ children }: { children: React.ReactNode }) => <span className="text-json-string">{children}</span>
const N = ({ children }: { children: React.ReactNode }) => <span className="text-json-number">{children}</span>
const B = ({ children }: { children: React.ReactNode }) => <span className="text-json-boolean">{children}</span>
