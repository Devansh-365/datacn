import { createMcpHandler } from "mcp-handler"
import { z } from "zod"
import { redis } from "@/lib/redis"
import {
  searchCatalog,
  listCatalog,
  getCatalogItem,
  getInstallCommand,
  getExample,
  type CatalogKind,
} from "@/lib/mcp/catalog"

export const runtime = "nodejs"

async function countCall(tool: string): Promise<void> {
  if (!redis) return
  try {
    await redis.incr(`mcp:calls:${tool}`)
  } catch {
    // fail open — missing redis should never break tool calls
  }
}

const handler = createMcpHandler(
  (server) => {
    // ─── search_components ───────────────────────────────────────────────────
    server.registerTool(
      "search_components",
      {
        title: "Search Components",
        description:
          "Fuzzy search across datacn components, blocks and adapters by keyword or use case. " +
          "Call this when you need to find the right component for a scraping scenario, e.g. " +
          "'compare runs', 'export CSV', 'show JSON output', 'schedule cron'. " +
          "Returns name, kind, category, description, and install command.",
        inputSchema: z.object({
          query: z.string().describe(
            "Search keywords describing the use case, e.g. 'compare scraper runs', 'export CSV', 'cron schedule'"
          ),
          limit: z
            .number()
            .int()
            .min(1)
            .max(20)
            .optional()
            .describe("Maximum results to return (default 10)"),
        }),
      },
      async ({ query, limit }) => {
        await countCall("search_components")
        const results = searchCatalog(query, limit ?? 10)
        if (results.length === 0) {
          return {
            content: [
              {
                type: "text",
                text: `No results for "${query}". Use list_components to see everything available.`,
              },
            ],
          }
        }
        const lines = results.map((e, i) => {
          return `${i + 1}. **${e.name}** (${e.kind}, ${e.category})\n   ${e.description}\n   Install: \`${e.installCmd}\``
        })
        return { content: [{ type: "text", text: lines.join("\n\n") }] }
      }
    )

    // ─── list_components ─────────────────────────────────────────────────────
    server.registerTool(
      "list_components",
      {
        title: "List Components",
        description:
          "List all datacn components, blocks and adapters that can be installed. " +
          "Optionally filter by kind (component | block | adapter) or category. " +
          "Returns name, slug, kind, category, description, and install command.",
        inputSchema: z.object({
          kind: z
            .enum(["component", "block", "adapter"])
            .optional()
            .describe("Filter by kind: component, block, or adapter"),
          category: z
            .string()
            .optional()
            .describe(
              "Filter by category, e.g. 'viewers', 'tables', 'forms', 'monitoring', 'adapters'"
            ),
        }),
      },
      async ({ kind, category }) => {
        await countCall("list_components")
        const entries = listCatalog(kind as CatalogKind | undefined, category)
        if (entries.length === 0) {
          return { content: [{ type: "text", text: "No items match those filters." }] }
        }

        // group by kind for readability
        const grouped = new Map<string, typeof entries>()
        for (const e of entries) {
          if (!grouped.has(e.kind)) grouped.set(e.kind, [])
          grouped.get(e.kind)!.push(e)
        }

        const sections = Array.from(grouped.entries()).map(([k, items]) => {
          const label = k[0].toUpperCase() + k.slice(1) + "s"
          const lines = items
            .map((e) => `- **${e.name}** (\`${e.slug}\`): ${e.description}`)
            .join("\n")
          return `## ${label}\n\n${lines}`
        })

        return { content: [{ type: "text", text: sections.join("\n\n") }] }
      }
    )

    // ─── get_component ───────────────────────────────────────────────────────
    server.registerTool(
      "get_component",
      {
        title: "Get Component",
        description:
          "Get the full details for a datacn component, block or adapter: description, " +
          "when to use it, props table, keyboard shortcuts, accessibility notes, usage snippet, " +
          "npm and registry dependencies, install command, and the full source. " +
          "Call this before writing code that uses a datacn component.",
        inputSchema: z.object({
          name: z
            .string()
            .describe(
              "Component slug or name, e.g. 'json-viewer', 'dataset-diff', 'adapter-apify'"
            ),
          include_source: z
            .boolean()
            .optional()
            .describe("Include full source file(s) in the response (default true)"),
        }),
      },
      async ({ name, include_source }) => {
        await countCall("get_component")
        const result = getCatalogItem(name, include_source ?? true)

        if ("error" in result) {
          return { content: [{ type: "text", text: result.error }] }
        }

        const lines: string[] = []
        lines.push(`# ${result.name} (${result.kind})`)
        lines.push(`\n${result.description}\n`)
        lines.push(`**Category:** ${result.category}`)
        lines.push(`**Install:** \`${result.installCmd}\``)
        lines.push(`**Registry URL:** ${result.registryUrl}`)

        if (result.whenToUse?.length) {
          lines.push(`\n## When to use\n${result.whenToUse.map((s) => `- ${s}`).join("\n")}`)
        }
        if (result.whenNotToUse?.length) {
          lines.push(
            `\n## When not to use\n${result.whenNotToUse.map((s) => `- ${s}`).join("\n")}`
          )
        }
        if (result.usage) {
          lines.push(`\n## Usage\n\`\`\`tsx\n${result.usage}\n\`\`\``)
        }
        if (result.props?.length) {
          lines.push(
            `\n## Props\n| Prop | Type | Default | Req | Description |\n|------|------|---------|-----|-------------|`
          )
          for (const p of result.props) {
            lines.push(
              `| \`${p.name}\` | \`${p.type}\` | ${p.default ?? ""} | ${p.required ? "yes" : ""} | ${p.description} |`
            )
          }
        }
        if (result.keyboard?.length) {
          lines.push(`\n## Keyboard\n| Keys | Action |\n|------|--------|`)
          for (const k of result.keyboard) {
            lines.push(`| ${k.keys} | ${k.action} |`)
          }
        }
        if (result.accessibility?.length) {
          lines.push(
            `\n## Accessibility\n${result.accessibility.map((s) => `- ${s}`).join("\n")}`
          )
        }
        if (result.dependencies?.length) {
          lines.push(
            `\n## npm dependencies\n${result.dependencies.map((d) => `- \`${d}\``).join("\n")}`
          )
        }
        if (result.registryDependencies?.length) {
          lines.push(
            `\n## Registry dependencies\n${result.registryDependencies.map((d) => `- ${d}`).join("\n")}`
          )
        }
        if (result.source) {
          lines.push(`\n## Source\n\n${result.source}`)
        }

        return { content: [{ type: "text", text: lines.join("\n") }] }
      }
    )

    // ─── get_example ─────────────────────────────────────────────────────────
    server.registerTool(
      "get_example",
      {
        title: "Get Example",
        description:
          "Get the demo source for a datacn component ready to paste. " +
          "Call this when you want a working example that shows the component with realistic scraping data.",
        inputSchema: z.object({
          name: z
            .string()
            .describe("Component slug or name, e.g. 'json-viewer', 'dataset-diff'"),
        }),
      },
      async ({ name }) => {
        await countCall("get_example")
        const result = getExample(name)
        if (typeof result === "object" && "error" in result) {
          return { content: [{ type: "text", text: result.error }] }
        }
        return { content: [{ type: "text", text: result }] }
      }
    )

    // ─── get_install_command ─────────────────────────────────────────────────
    server.registerTool(
      "get_install_command",
      {
        title: "Get Install Command",
        description:
          "Get the shadcn CLI command to install one or more datacn components at once. " +
          "Use method=cli (default) for @datacn namespace installs, or method=url for direct registry URL installs.",
        inputSchema: z.object({
          names: z
            .array(z.string())
            .min(1)
            .describe(
              "Component slugs to install, e.g. ['json-viewer', 'dataset-diff']"
            ),
          method: z
            .enum(["cli", "url"])
            .optional()
            .describe(
              "cli (default): uses @datacn/name namespace; url: uses https://ui.getascraper.com/r/name.json"
            ),
        }),
      },
      async ({ names, method }) => {
        await countCall("get_install_command")
        const result = getInstallCommand(names, method ?? "cli")
        if (typeof result === "object" && "error" in result) {
          return { content: [{ type: "text", text: result.error }] }
        }
        return { content: [{ type: "text", text: result }] }
      }
    )
  },
  {
    serverInfo: { name: "datacn", version: "1.0.0" },
  }
)

export { handler as GET, handler as POST }
