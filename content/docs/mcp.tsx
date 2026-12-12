import Link from "next/link"
import { CopyButton } from "@/components/site/copy-button"
import { McpClientPicker } from "@/components/site/mcp-client-picker"
import { site } from "@/lib/site"

export const meta = {
  title: "MCP server",
  description:
    "Connect Claude Code, Cursor, Windsurf or any MCP-compatible agent to the datacn component registry.",
}

// ── Tool definitions (from the MCP contract) ──────────────────────────────────

const TOOLS = [
  {
    name: "search_components",
    signature: "query: string, limit?: number",
    purpose:
      "Fuzzy search across components, blocks and adapters. Returns name, kind, category, description and install command.",
  },
  {
    name: "list_components",
    signature: 'kind?: "component" | "block" | "adapter", category?: string',
    purpose: "Everything installable, grouped. Useful for browsing all available items.",
  },
  {
    name: "get_component",
    signature: "name: string, include_source?: boolean",
    purpose:
      "Full details: description, when to use, props table, keyboard shortcuts, accessibility notes, usage snippet, install command and source files.",
  },
  {
    name: "get_example",
    signature: "name: string",
    purpose:
      "The demo source for an item, ready to paste into your project.",
  },
  {
    name: "get_install_command",
    signature: 'names: string[], method?: "cli" | "url"',
    purpose:
      "One shadcn command that installs all named items in a single run.",
  },
]

// ── Example prompts (from the MCP contract) ───────────────────────────────────

const PROMPTS = [
  {
    id: "table",
    text: "Show yesterday's scrape as a table I can filter and export to CSV.",
  },
  {
    id: "diff",
    text: "Add a page that compares today's run with the last one and highlights changed prices.",
  },
  {
    id: "cron",
    text: "Let users schedule the scraper with a cron picker and show the next five runs.",
  },
]

// ── Page component ────────────────────────────────────────────────────────────

export default function McpContent() {
  return (
    <div>
      {/* ── Connect your agent ──────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="mb-3 text-2xl">Connect your agent</h2>
        <p className="mb-5 text-[15px] leading-relaxed text-muted-foreground">
          Add datacn as an MCP server and your agent can search components, read full source code
          and generate install commands without leaving your editor. It works without an account or API key.
        </p>

        {/* Endpoint URL */}
        <div className="mb-6">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Endpoint URL
          </p>
          <div className="flex items-center gap-2 overflow-hidden rounded-md border border-border/60 bg-background px-3 py-2.5">
            <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-foreground">
              {site.mcpUrl}
            </code>
            <CopyButton value={site.mcpUrl} label="Copy URL" />
          </div>
        </div>

        {/* Client picker */}
        <McpClientPicker mcpUrl={site.mcpUrl} />
      </section>

      {/* ── Tools ───────────────────────────────────────────────────────── */}
      <section className="mt-14">
        <h2 className="mb-3 text-2xl">Tools</h2>
        <p className="mb-5 text-[15px] leading-relaxed text-muted-foreground">
          Your agent picks the tool from what you ask. You never call these by hand.
        </p>
        <div className="overflow-hidden rounded-lg border border-border/60">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-border/60 bg-card">
                <th className="px-4 py-2.5 text-left font-medium text-muted-foreground">Tool</th>
                <th className="hidden px-4 py-2.5 text-left font-medium text-muted-foreground sm:table-cell">
                  Signature
                </th>
                <th className="px-4 py-2.5 text-left font-medium text-muted-foreground">
                  Purpose
                </th>
              </tr>
            </thead>
            <tbody>
              {TOOLS.map((tool, i) => (
                <tr
                  key={tool.name}
                  className={i < TOOLS.length - 1 ? "border-b border-border/60" : undefined}
                >
                  <td className="px-4 py-3 align-top">
                    <code className="font-mono text-[12px] text-foreground">{tool.name}</code>
                  </td>
                  <td className="hidden px-4 py-3 align-top sm:table-cell">
                    <code className="font-mono text-[12px] text-muted-foreground">
                      {tool.signature}
                    </code>
                  </td>
                  <td className="px-4 py-3 align-top text-muted-foreground leading-relaxed">
                    {tool.purpose}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Try it ──────────────────────────────────────────────────────── */}
      <section className="mt-14">
        <h2 className="mb-3 text-2xl">Try it</h2>
        <p className="mb-5 text-[15px] leading-relaxed text-muted-foreground">
          Paste any of these prompts into your agent after connecting. It will search the registry,
          pick the right component and install it.
        </p>
        <div className="space-y-3">
          {PROMPTS.map((prompt) => (
            <div key={prompt.id} className="group flex items-start gap-3 rounded-lg border border-border/60 bg-card p-4">
              <p className="flex-1 text-[14px] leading-relaxed text-foreground">{prompt.text}</p>
              <CopyButton
                value={prompt.text}
                label="Copy prompt"
                className="shrink-0 text-faint group-hover:text-muted-foreground"
              />
            </div>
          ))}
        </div>
      </section>

      {/* ── If it does not connect ───────────────────────────────────────── */}
      <section className="mt-14">
        <h2 className="mb-3 text-2xl">If it does not connect</h2>
        <ul className="space-y-2 text-[14px] text-muted-foreground">
          {[
            "Restart your editor after saving the config file.",
            <>
              Double-check the URL. It must end in{" "}
              <code className="rounded bg-surface-raised px-1 font-mono text-[12px] text-foreground">
                /mcp
              </code>
              .
            </>,
            <>
              In Claude Code, run{" "}
              <code className="rounded bg-surface-raised px-1 font-mono text-[12px] text-foreground">
                /mcp
              </code>{" "}
              to see which servers are connected and check the error message.
            </>,
            "Corporate proxies sometimes block server-sent events. Ask your IT team to allowlist ui.getascraper.com.",
          ].map((item, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="mt-1 size-1.5 shrink-0 rounded-full bg-border" />
              <span className="leading-relaxed">{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Without the MCP server ──────────────────────────────────────── */}
      <section className="mt-14">
        <h2 className="mb-3 text-2xl">Without the MCP server</h2>
        <p className="mb-4 text-[15px] leading-relaxed text-muted-foreground">
          If your agent does not support MCP, use the prompt-based install flow or point it at the
          machine-readable docs.
        </p>
        <ul className="space-y-2 text-[14px] text-muted-foreground">
          <li className="flex gap-2.5">
            <span className="mt-1 size-1.5 shrink-0 rounded-full bg-border" />
            <span>
              <Link href="/docs/agents" className="text-foreground underline-offset-3 hover:underline">
                Agent install
              </Link>{" "}
              explains the copy-prompt flow for agents without MCP.
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="mt-1 size-1.5 shrink-0 rounded-full bg-border" />
            <span>
              <Link
                href="/llms.txt"
                className="font-mono text-[12px] text-foreground underline-offset-3 hover:underline"
              >
                {site.url}/llms.txt
              </Link>{" "}
              lists every component with a one-line description and install command.
            </span>
          </li>
        </ul>
      </section>
    </div>
  )
}
