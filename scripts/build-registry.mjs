// Merges registry/items/*.json into the root registry.json, then `shadcn build` writes public/r.
// Source files live in registry/datacn/ui (components) and registry/datacn/lib (adapters) so the
// shadcn CLI rewrites cross imports like "@/registry/datacn/ui/x" to "@/components/ui/x" on install.
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const root = new URL("..", import.meta.url).pathname
const dir = join(root, "registry/items")
const items = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")))
  .sort((a, b) => a.name.localeCompare(b.name))

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "datacn",
  homepage: "https://ui.getascraper.com",
  items,
}
writeFileSync(join(root, "registry.json"), JSON.stringify(registry, null, 2) + "\n")
console.log(`registry.json: ${items.length} items (${items.map((i) => i.name).join(", ")})`)
