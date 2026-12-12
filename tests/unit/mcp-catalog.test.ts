import { describe, expect, it } from "vitest"
import {
  searchCatalog,
  listCatalog,
  getCatalogItem,
  getInstallCommand,
  getExample,
} from "@/lib/mcp/catalog"

describe("searchCatalog", () => {
  it("finds dataset-diff for 'compare runs'", () => {
    const results = searchCatalog("compare runs")
    const slugs = results.map((r) => r.slug)
    expect(slugs).toContain("dataset-diff")
  })

  it("respects limit", () => {
    const results = searchCatalog("data", 3)
    expect(results.length).toBeLessThanOrEqual(3)
  })

  it("returns empty array for nonsense query", () => {
    const results = searchCatalog("xyzxyz_no_match_12345")
    expect(results).toHaveLength(0)
  })

  it("includes score > 0 on each result", () => {
    const results = searchCatalog("json viewer")
    expect(results.length).toBeGreaterThan(0)
    results.forEach((r) => expect(r.score).toBeGreaterThan(0))
  })
})

describe("listCatalog", () => {
  it("returns all items when called with no filters", () => {
    const all = listCatalog()
    expect(all.length).toBeGreaterThan(0)
    const slugs = all.map((e) => e.slug)
    expect(slugs).toContain("json-viewer")
    expect(slugs).toContain("dataset-diff")
    expect(slugs).toContain("adapter-apify")
  })

  it("includes at least one block", () => {
    const blocks = listCatalog("block")
    expect(blocks.length).toBeGreaterThan(0)
    blocks.forEach((e) => expect(e.kind).toBe("block"))
  })

  it("filters by kind=component", () => {
    const comps = listCatalog("component")
    expect(comps.length).toBeGreaterThan(0)
    comps.forEach((e) => expect(e.kind).toBe("component"))
  })

  it("filters by kind=adapter", () => {
    const adapters = listCatalog("adapter")
    expect(adapters).toHaveLength(1)
    expect(adapters[0].slug).toBe("adapter-apify")
  })

  it("filters by category=viewers", () => {
    const viewers = listCatalog("component", "viewers")
    expect(viewers.length).toBeGreaterThan(0)
    viewers.forEach((e) => expect(e.category).toBe("viewers"))
  })
})

describe("getCatalogItem", () => {
  it("returns description and props for json-viewer", () => {
    const result = getCatalogItem("json-viewer", false)
    expect("error" in result).toBe(false)
    if ("error" in result) return
    expect(result.slug).toBe("json-viewer")
    expect(result.description).toBeTruthy()
    expect(result.props).toBeDefined()
    expect(result.props!.length).toBeGreaterThan(0)
  })

  it("includes source when include_source=true", () => {
    const result = getCatalogItem("json-viewer", true)
    if ("error" in result) throw new Error(result.error)
    expect(result.source).toBeDefined()
    // The fenced block should reference the file path
    expect(result.source).toContain("json-viewer")
  })

  it("includes whenToUse and whenNotToUse for dataset-diff", () => {
    const result = getCatalogItem("dataset-diff", false)
    if ("error" in result) throw new Error(result.error)
    expect(result.whenToUse?.length).toBeGreaterThan(0)
    expect(result.whenNotToUse?.length).toBeGreaterThan(0)
  })

  it("accepts name by display name as well as slug", () => {
    const bySlug = getCatalogItem("json-viewer", false)
    const byName = getCatalogItem("JSON Viewer", false)
    expect("error" in bySlug).toBe(false)
    expect("error" in byName).toBe(false)
    if ("error" in bySlug || "error" in byName) return
    expect(bySlug.slug).toBe(byName.slug)
  })

  it("returns error with suggestions for unknown name", () => {
    const result = getCatalogItem("not-a-real-component-xyz")
    expect("error" in result).toBe(true)
    if (!("error" in result)) return
    expect(result.error).toContain("not-a-real-component-xyz")
    expect(Array.isArray(result.suggestions)).toBe(true)
  })
})

describe("getInstallCommand", () => {
  it("builds cli command for single component", () => {
    const cmd = getInstallCommand(["json-viewer"], "cli")
    expect(typeof cmd).toBe("string")
    expect(cmd).toContain("npx shadcn@latest add")
    expect(cmd).toContain("@datacn/json-viewer")
  })

  it("builds cli command for multiple components", () => {
    const cmd = getInstallCommand(["json-viewer", "dataset-diff"], "cli")
    expect(typeof cmd).toBe("string")
    expect(cmd).toContain("@datacn/json-viewer")
    expect(cmd).toContain("@datacn/dataset-diff")
  })

  it("builds url command for multiple names", () => {
    const cmd = getInstallCommand(["json-viewer", "dataset-diff"], "url")
    expect(typeof cmd).toBe("string")
    expect(cmd).toContain("npx shadcn@latest add")
    expect(cmd).toContain("json-viewer.json")
    expect(cmd).toContain("dataset-diff.json")
  })

  it("returns error with suggestions for unknown name", () => {
    const result = getInstallCommand(["not-real-xyz"])
    expect(typeof result).toBe("object")
    if (typeof result === "string") return
    expect(result.error).toContain("not-real-xyz")
    expect(Array.isArray(result.suggestions)).toBe(true)
  })

  it("accepts adapter-apify", () => {
    const cmd = getInstallCommand(["adapter-apify"], "cli")
    expect(typeof cmd).toBe("string")
    expect(cmd).toContain("@datacn/adapter-apify")
  })
})

describe("getExample", () => {
  it("returns source for json-viewer", () => {
    const result = getExample("json-viewer")
    expect(typeof result).toBe("string")
    if (typeof result === "object") return
    expect(result).toContain("json-viewer")
  })

  it("returns error for unknown name", () => {
    const result = getExample("not-a-real-component-xyz")
    expect(typeof result).toBe("object")
    if (typeof result === "string") return
    expect("error" in result).toBe(true)
  })
})
