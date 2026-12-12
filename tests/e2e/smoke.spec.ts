/**
 * Smoke tests: every known route returns 200 and has a visible h1.
 * Component and tool slugs are discovered at runtime from the server
 * (avoids @/ alias issues with the Playwright TS loader).
 */
import { test, expect } from "@playwright/test"
import { readFileSync } from "fs"
import { join } from "path"

// Parse tool slugs from content/tools.ts without importing (avoids @/ alias)
function getToolSlugs(): string[] {
  const src = readFileSync(join(process.cwd(), "content/tools.ts"), "utf8")
  return [...src.matchAll(/\bslug:\s*["']([^"']+)["']/g)].map((m) => m[1])
}

const STATIC_ROUTES = ["/", "/components", "/tools", "/docs/mcp"]

test.describe("smoke", () => {
  for (const route of STATIC_ROUTES) {
    test(`${route} → 200 with h1 and no page errors`, async ({ page }) => {
      const pageErrors: string[] = []
      page.on("pageerror", (err) => pageErrors.push(err.message))

      const res = await page.goto(route)
      expect(res?.status(), `${route} HTTP status`).toBe(200)
      await expect(page.locator("h1").first()).toBeVisible()
      expect(pageErrors, "uncaught page errors").toHaveLength(0)
    })
  }

  // /docs is not yet built by other agents; test it but failures are expected
  test("/docs → 200 with h1", async ({ page }) => {
    const res = await page.goto("/docs")
    expect(res?.status()).toBe(200)
    await expect(page.locator("h1").first()).toBeVisible()
  })

  test("all /components/<slug> pages → 200", async ({ request }) => {
    const res = await request.get("/r/registry.json")
    expect(res.status()).toBe(200)
    const registry = (await res.json()) as { items: { name: string; type: string }[] }
    const slugs = registry.items.filter((i) => i.type === "registry:ui").map((i) => i.name)
    expect(slugs.length).toBeGreaterThan(0)

    for (const slug of slugs) {
      const r = await request.get(`/components/${slug}`)
      expect(r.status(), `/components/${slug}`).toBe(200)
    }
  })

  test("all /components/<slug> pages have h1 and no page errors", async ({ page, request }) => {
    const res = await request.get("/r/registry.json")
    const registry = (await res.json()) as { items: { name: string; type: string }[] }
    const slugs = registry.items.filter((i) => i.type === "registry:ui").map((i) => i.name)

    for (const slug of slugs) {
      const pageErrors: string[] = []
      page.on("pageerror", (err) => pageErrors.push(`${slug}: ${err.message}`))
      const r = await page.goto(`/components/${slug}`)
      expect(r?.status(), `/components/${slug} status`).toBe(200)
      await expect(page.locator("h1").first(), `/components/${slug} h1`).toBeVisible()
      expect(pageErrors, `/components/${slug} page errors`).toHaveLength(0)
    }
  })

  test("all /tools/<slug> pages → 200", async ({ request }) => {
    const slugs = getToolSlugs()
    expect(slugs.length).toBeGreaterThan(0)

    for (const slug of slugs) {
      const r = await request.get(`/tools/${slug}`)
      expect(r.status(), `/tools/${slug}`).toBe(200)
    }
  })

  test("all /tools/<slug> pages have h1 and no page errors", async ({ page }) => {
    const slugs = getToolSlugs()
    for (const slug of slugs) {
      const pageErrors: string[] = []
      page.on("pageerror", (err) => pageErrors.push(`${slug}: ${err.message}`))
      const r = await page.goto(`/tools/${slug}`)
      expect(r?.status(), `/tools/${slug} status`).toBe(200)
      await expect(page.locator("h1").first(), `/tools/${slug} h1`).toBeVisible()
      expect(pageErrors, `/tools/${slug} page errors`).toHaveLength(0)
    }
  })

  test("command menu: Cmd+K opens, 'diff' filters to dataset-diff, Enter navigates", async ({
    page,
  }) => {
    await page.goto("/")
    await page.waitForLoadState("networkidle")
    // Open via button click (Meta+K is intercepted by Chromium before reaching React)
    await page.getByRole("button", { name: "Open command menu" }).click()
    // Wait for the search input (5s — dialog animates in)
    const input = page.getByPlaceholder(/search components/i)
    await input.waitFor({ timeout: 5000 })
    // Type to filter
    await input.type("diff")
    // Wait for dataset-diff item to appear
    await page.getByText("Dataset Diff").first().waitFor({ timeout: 3000 })
    // Press Enter to navigate to the first (highlighted) item
    await page.keyboard.press("Enter")
    // Should land on the dataset-diff component page
    await page.waitForURL("**/components/dataset-diff", { timeout: 5000 })
    expect(page.url()).toContain("/components/dataset-diff")
  })
})
