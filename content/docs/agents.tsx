import { CodeBlock } from "@/components/site/code-block"
import { AgentName, BrandLogo, CLIENT_BRAND } from "@/components/site/brand-logos"

export const meta = {
  title: "Agent install",
  description:
    "Install and configure datacn components via Claude Code, Cursor, v0 and the shadcn MCP server.",
}

const mcpConfig = `{
  "registries": {
    "@datacn": "https://ui.getascraper.com/r/{name}.json"
  }
}`

const claudePrompt = `Install the datacn json-viewer component into this project.

Component: @datacn/json-viewer
Install: npx shadcn@latest add @datacn/json-viewer

Usage:
import { JsonViewer } from "@/components/ui/json-viewer"

<JsonViewer data={yourData} defaultExpanded={1} maxHeight={480} />

After installing, replace sample data with real data from this codebase.`

const registryIndexUrl = `https://ui.getascraper.com/r/registry.json`

const cursorPrompt = `Add @datacn/json-viewer to show the API response in the debug panel.
Install it, then render it in components/debug-panel.tsx.`

export default function AgentsContent() {
  return (
    <div>
      <section className="mt-10">
        <h2 className="mb-3 text-2xl">Copy prompt flow</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          Every component page has a Copy prompt button. Click it, paste the result into your agent,
          and the agent installs the component and wires it to your data in one shot. The prompt
          includes the install command, props reference, and instructions to replace sample data with
          real code from your project.
        </p>
        <div className="mt-6 overflow-hidden rounded-xl border">
          <div className="border-b bg-card px-4 py-2.5 text-[12px] text-muted-foreground">
            Example prompt copied from the JSON Viewer page
          </div>
          <CodeBlock code={claudePrompt} lang="bash" />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Machine-readable docs</h2>
        <p className="mb-4 text-[15px] text-muted-foreground leading-relaxed">
          Two text files are served at the root for agents that read them before writing code:
        </p>
        <ul className="space-y-3 text-[14px] text-muted-foreground">
          <li>
            <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
              https://ui.getascraper.com/llms.txt
            </code>{" "}
            lists every component with a one-line description and install command.
          </li>
          <li>
            <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
              https://ui.getascraper.com/llms-full.txt
            </code>{" "}
            includes props, usage examples, and when-to-use guidance for every component.
          </li>
        </ul>
        <p className="mt-4 text-[14px] text-muted-foreground">
          The shadcn CLI also fetches the registry catalog at:
        </p>
        <div className="mt-2">
          <CodeBlock code={registryIndexUrl} lang="bash" />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">shadcn MCP server</h2>
        <p className="mb-4 text-[15px] text-muted-foreground leading-relaxed">
          If you are using an agent with MCP support (Claude Code, Cursor, etc.), add the{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            @datacn
          </code>{" "}
          namespace to your project-level MCP or{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            components.json
          </code>
          . The shadcn MCP server resolves the namespace against the registry URL and the agent can
          install components without you spelling out the full URL.
        </p>
        <CodeBlock code={mcpConfig} lang="json" />
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Example prompts</h2>
        <p className="mb-4 text-[15px] text-muted-foreground leading-relaxed">
          These work in <AgentName client="claude-code">Claude Code</AgentName>, <AgentName client="cursor">Cursor</AgentName> and{" "}
          <AgentName client="v0">v0</AgentName>. Keep them short: agents read the registry and
          infer props from the full prompt if needed.
        </p>
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="mb-2 flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
              <BrandLogo brand={CLIENT_BRAND["claude-code"]} className="size-3.5" />
              Claude Code
            </p>
            <p className="text-[13px] text-foreground">
              Install @datacn/dataset-table and render the results array from lib/api.ts in
              app/results/page.tsx.
            </p>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <p className="mb-2 flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
              <BrandLogo brand={CLIENT_BRAND["cursor"]} className="size-3.5" />
              Cursor
            </p>
            <CodeBlock code={cursorPrompt} lang="bash" />
          </div>
          <div className="rounded-xl border bg-card p-4">
            <p className="mb-2 flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
              <BrandLogo brand={CLIENT_BRAND["v0"]} className="size-3.5" />
              v0
            </p>
            <p className="text-[13px] text-foreground">
              Use @datacn/cron-builder to let users set a schedule. Show the next five run times
              below the builder.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
