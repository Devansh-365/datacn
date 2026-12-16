export interface BlockMeta {
  slug: string
  name: string
  /** One line description. No em dashes. */
  description: string
  /** Source file paths relative to the repo root, used for the Code tab. */
  files: string[]
}

export const blocks: BlockMeta[] = [
  {
    slug: "run-detail",
    name: "Run Detail",
    description:
      "See what happened in a run: status, duration, cost, every timeline event, the full log and the output data, all on one page.",
    files: ["registry/datacn/blocks/run-detail.tsx"],
  },
  {
    slug: "dataset-explorer",
    name: "Dataset Explorer",
    description:
      "Browse your scraped rows in a sortable table, then inspect any row's raw JSON in a side panel.",
    files: ["registry/datacn/blocks/dataset-explorer.tsx"],
  },
  {
    slug: "usage-overview",
    name: "Usage Overview",
    description:
      "Track compute and proxy spend against your plan limits, see the cost breakdown for the current period, and review recent runs.",
    files: ["registry/datacn/blocks/usage-overview.tsx"],
  },
  {
    slug: "fleet-board",
    name: "Fleet Board",
    description:
      "See every scraper on one screen and spot the ones that failed, went quiet or started returning thin data.",
    files: ["registry/datacn/blocks/fleet-board.tsx"],
  },
]

export function getBlock(slug: string) {
  return blocks.find((b) => b.slug === slug)
}
