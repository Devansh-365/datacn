export type Category = "viewers" | "tables" | "forms" | "monitoring" | "adapters"

export interface PropDoc {
  name: string
  type: string
  default?: string
  required?: boolean
  description: string
}

export interface ComponentMeta {
  slug: string
  name: string
  /** One line, shown on cards and under the H1. No em dashes. */
  description: string
  category: Category
  status: "live" | "soon"
  wave: 1 | 2 | 3
  /** Source files shown in the Code tab, relative to the repo root. */
  files: string[]
  dependencies: string[]
  registryDependencies: string[]
  /** Import plus minimal JSX shown in the Usage block. */
  usage: string
  props: PropDoc[]
  keyboard?: { keys: string; action: string }[]
  accessibility?: string[]
  whenToUse: string[]
  whenNotToUse: string[]
  related: string[]
  /** Slug of the free tool page built from this component, if any. */
  tool?: string
}

export const categoryLabels: Record<Category, string> = {
  viewers: "Viewers",
  tables: "Tables",
  forms: "Forms",
  monitoring: "Monitoring",
  adapters: "Adapters",
}
