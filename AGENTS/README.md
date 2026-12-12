# datacn for AI Agents

Open source shadcn components for data pipeline and scraping apps. Install any component from an AI agent in one command.

## Install a component

Add the registry to `components.json` once:

```json
{ "registries": { "@datacn": "https://ui.getascraper.com/r/{name}.json" } }
```

Then install by name in any project that already has shadcn set up:

```bash
npx shadcn@latest add @datacn/json-viewer
```

Or use the direct URL without any configuration:

```bash
npx shadcn@latest add https://ui.getascraper.com/r/json-viewer.json
```

## MCP configuration

Add the `@datacn` namespace to your project's `components.json` so the CLI resolves it without full URLs:

```json
{
  "registries": {
    "@datacn": "https://ui.getascraper.com/r/{name}.json"
  }
}
```

## Registry index

The full catalog is at:

```
https://ui.getascraper.com/r/registry.json
```

Each item is at:

```
https://ui.getascraper.com/r/<name>.json
```

## Machine-readable docs

```
https://ui.getascraper.com/llms.txt        component list with one-line descriptions
https://ui.getascraper.com/llms-full.txt   full props, usage, and when-to-use for every component
```

## Available components

| Name | Install | Description |
|---|---|---|
| json-viewer | `@datacn/json-viewer` | Collapsible JSON tree with search, copy path, and virtualization |
| dataset-diff | `@datacn/dataset-diff` | Side-by-side or unified JSON diff viewer |
| dataset-table | `@datacn/dataset-table` | Sortable, filterable data table with CSV, JSON, JSONL, and XLSX export |
| input-schema-form | `@datacn/input-schema-form` | Form generated from a JSON Schema or Apify actor input schema |
| cron-builder | `@datacn/cron-builder` | Visual cron expression builder with plain English translation and next-run preview |
| timeline | `@datacn/timeline` | Event timeline for run history with status indicators |

## Example prompts

**Claude Code:**
```
Install @datacn/json-viewer and render the run output from lib/api.ts in app/results/page.tsx.
```

**Cursor:**
```
Add @datacn/dataset-table to show scraped products in components/product-list.tsx.
Use sortable and exportable props.
```

**v0:**
```
Use @datacn/cron-builder to let users configure a scrape schedule.
Show the next five run times below the builder.
```

## Writing code that uses datacn components

After installing, components live in your `components/ui/` directory as plain TypeScript source. Import them like any other shadcn component:

```tsx
import { JsonViewer } from "@/components/ui/json-viewer"
import { DatasetTable } from "@/components/ui/dataset-table"
import { Timeline } from "@/components/ui/timeline"
```

Props are typed and exported from each component file. Run `npx tsc --noEmit` to verify after wiring them up.

## Apify adapter

If the project uses the Apify platform, install the adapter to convert run output to component props:

```bash
npx shadcn@latest add @datacn/adapter-apify
```

```ts
import { fromApifyRun } from "@/components/ui/adapter-apify"

const { timeline, status } = fromApifyRun(run)
```

## Contributing a component

1. Source file in `registry/datacn/ui/<slug>.tsx`
2. Registry item in `registry/items/<slug>.json`
3. Metadata in `content/components/<slug>.ts`
4. Demo in `components/demos/<slug>.tsx`
5. Tests in `tests/unit/<slug>.test.tsx`

See `CONTRIBUTING.md` at the repo root for the full checklist.
