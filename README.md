# datacn

by [GetAScraper](https://getascraper.com)

Ready-made screens for scraper and data pipeline apps.

Your customers ask why today's export has 40 fewer rows, why the 3am run failed and how much of their budget is left. datacn gives you the screens that answer those questions: run history, live logs, diffs between runs, CSV exports, input forms and schedules. Add one with a single command and the code lands in your repo, so you can change anything.

```bash
npx shadcn@latest add https://ui.getascraper.com/r/dataset-diff.json
```

[Browse the components](https://ui.getascraper.com/components) · [See a full dashboard](https://ui.getascraper.com/demo/scraper-dashboard) · [Connect your coding agent](https://ui.getascraper.com/docs/mcp)

## What you can add

**See the data**

| Component | What it does |
|---|---|
| [JSON Viewer](https://ui.getascraper.com/components/json-viewer) | Browse any JSON payload as a tree, search it and copy the path to any value. |
| [Dataset Diff](https://ui.getascraper.com/components/dataset-diff) | See what changed between two runs: added, removed and edited fields, side by side. |
| [Log Viewer](https://ui.getascraper.com/components/log-viewer) | Follow live logs, filter by level and search for the line that broke. |
| [Source vs Extracted](https://ui.getascraper.com/components/source-vs-extracted) | Put the page next to the extracted fields so anyone can check the data against the source. |

**Work with rows and runs**

| Component | What it does |
|---|---|
| [Dataset Table](https://ui.getascraper.com/components/dataset-table) | Sort, filter and export scraped rows to CSV, JSON, JSONL or Excel. |
| [Runs Table](https://ui.getascraper.com/components/runs-table) | List past runs with status, duration, item count and cost. |
| [Cost Breakdown](https://ui.getascraper.com/components/cost-breakdown) | Break a run's cost into line items, with a total at the bottom. |
| [Export Menu](https://ui.getascraper.com/components/export-menu) | One menu that downloads any rows as CSV, JSON, JSONL or Excel. |

**Set up a scrape**

| Component | What it does |
|---|---|
| [Input Schema Form](https://ui.getascraper.com/components/input-schema-form) | Turn a JSON Schema or Apify input schema into a form that catches bad values before the run starts. |
| [Cron Builder](https://ui.getascraper.com/components/cron-builder) | Pick a schedule, read it back in plain English and check the next five runs. |
| [URL List Input](https://ui.getascraper.com/components/url-list-input) | Paste a pile of URLs and catch duplicates and typos before the crawl starts. |

**Watch it run**

| Component | What it does |
|---|---|
| [Timeline](https://ui.getascraper.com/components/timeline) | Show each step of a run in order, with its status and timing. |
| [Crawl Progress](https://ui.getascraper.com/components/crawl-progress) | Show handled, queued and failed requests with a live rate and an ETA. |
| [Credit Meter](https://ui.getascraper.com/components/credit-meter) | Show how much of a plan or budget is used, and warn before it runs out. |
| [Run Status Badge](https://ui.getascraper.com/components/run-status-badge) | A badge for every run state, with an icon and a label so it reads without color. |

**Whole pages.** [Blocks](https://ui.getascraper.com/blocks) put the components together into Run Detail, Dataset Explorer and Usage Overview screens. Install one and fill in your data.

## Install

datacn installs with the shadcn CLI, so your project needs a `components.json` (run `npx shadcn@latest init` if it doesn't have one). Add the registry once:

```json
{
  "registries": {
    "@datacn": "https://ui.getascraper.com/r/{name}.json"
  }
}
```

Then add components by name:

```bash
npx shadcn@latest add @datacn/runs-table @datacn/log-viewer
```

Each component becomes a file in `components/ui/`. Nothing to keep updated, and your Tailwind theme styles it.

## Using Apify?

The adapter turns Apify API responses into the shapes the components expect, so a runs page is a few lines:

```tsx
import { fromApifyRuns } from "@/lib/adapter-apify"
import { RunsTable } from "@/components/ui/runs-table"

export function RecentRuns({ runs }) {
  return <RunsTable runs={fromApifyRuns(runs)} />
}
```

```bash
npx shadcn@latest add @datacn/adapter-apify
```

Not on Apify? Every component takes plain arrays and objects, so it works with any scraper or pipeline.

## Let your coding agent install them

Add datacn as an MCP server and ask your agent for "a table of my last runs". It finds the component, reads its props and runs the install. Setup for Claude Code, Cursor, VS Code, Windsurf, Codex and ChatGPT is at [ui.getascraper.com/docs/mcp](https://ui.getascraper.com/docs/mcp).

```bash
claude mcp add --transport http datacn https://ui.getascraper.com/mcp
```

Every component page also has a prompt you can copy, and agents can read the full catalog at [ui.getascraper.com/llms.txt](https://ui.getascraper.com/llms.txt).

## Free tools

The site has browser tools built from these components: a [JSON viewer](https://ui.getascraper.com/tools/json-viewer), [JSON compare](https://ui.getascraper.com/tools/json-compare), [cron generator](https://ui.getascraper.com/tools/cron-generator), [JSON to CSV](https://ui.getascraper.com/tools/json-to-csv), [CSV viewer](https://ui.getascraper.com/tools/csv-viewer) and [JSONL viewer](https://ui.getascraper.com/tools/jsonl-viewer). Files stay on your machine.

## Run the site locally

```bash
pnpm install
pnpm dev               # http://localhost:3000
pnpm test              # unit tests
pnpm test:e2e          # browser tests
pnpm registry:build    # rebuild public/r from registry/
pnpm registry:validate # check every item declares its dependencies
```

Component source lives in `registry/datacn/`, registry items in `registry/items/`, and docs metadata in `content/`. [CONTRIBUTING.md](CONTRIBUTING.md) walks through adding a component.

## License

[MIT](LICENSE). Made by [Devansh Tiwari](https://devanshtiwari.com) at [GetAScraper](https://getascraper.com), which publishes hundreds of ready-made scrapers on the [Apify Store](https://apify.com/getascraper).
