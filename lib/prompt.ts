import type { ComponentMeta } from "@/content/types"
import { installCommand } from "./site"

/** The agent prompt copied by the "Copy prompt" button on each component page. */
export function agentPrompt(c: ComponentMeta) {
  const props = c.props
    .map((p) => `- ${p.name} (${p.type}${p.required ? ", required" : p.default ? `, default ${p.default}` : ""}): ${p.description}`)
    .join("\n")
  const deps = c.registryDependencies.length ? `Requires ${c.registryDependencies.join(", ")} from shadcn (installed automatically).` : ""
  return `Install the datacn ${c.slug} component into this project.

Component: @datacn/${c.slug}
Install: ${installCommand(c.slug)}
Fallback install: ${installCommand(c.slug, "url")}

Usage:
${c.usage}

Props:
${props}

The component uses the project's shadcn theme tokens. ${deps}
After installing, wire it to real data in this codebase instead of sample data.`
}
