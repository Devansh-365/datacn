import { components } from "@/content/components"
import { tools } from "@/content/tools"
import { installCommand, site } from "./site"
import { agentPrompt } from "./prompt"

export function llmsTxt() {
  const live = components.filter((c) => c.status === "live")
  return `# datacn

> Open source shadcn components for data pipelines and scraping apps. Install with the shadcn CLI: ${installCommand("json-viewer")}

## Components

${live.map((c) => `- [${c.name}](${site.url}/components/${c.slug}): ${c.description}`).join("\n")}

## Registry

- Index: ${site.url}/r/registry.json
- Item URL pattern: ${site.url}/r/{name}.json
- Namespace config for components.json: "registries": { "@datacn": "${site.url}/r/{name}.json" }

## Free tools

${tools.map((t) => `- [${t.name}](${site.url}/tools/${t.slug}): ${t.description}`).join("\n")}

## MCP

- Endpoint: ${site.url}/mcp (Streamable HTTP, no auth)
- Config key: "datacn"
- Tools: search_components, list_components, get_component, get_example, get_install_command

## Docs

- [Getting started](${site.url}/docs)
- [Installation](${site.url}/docs/installation)
- [Agent install](${site.url}/docs/agents)
- [Full reference for agents](${site.url}/llms-full.txt)
`
}

export function llmsFullTxt() {
  const live = components.filter((c) => c.status === "live")
  return `# datacn full reference

${live.map((c) => `## ${c.name}\n\n${c.description}\n\n${agentPrompt(c)}\n`).join("\n---\n\n")}`
}
