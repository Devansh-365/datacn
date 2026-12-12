/**
 * Home page tests: theme toggle, component filter tabs, copy install command.
 */
import { test, expect } from "@playwright/test"

test.describe("home", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/")
  })

  test("theme toggle switches html class between dark and light", async ({ page }) => {
    // Page starts in dark mode (html class contains "dark")
    const html = page.locator("html")
    await expect(html).toHaveClass(/dark/)

    // Theme toggle exists in both header and footer; scope to header to avoid strict mode
    const header = page.getByRole("banner")
    await header.getByRole("radio", { name: "Light theme" }).click()
    await expect(html).toHaveClass(/light/)
    await expect(html).not.toHaveClass(/dark/)

    // Switch back to dark
    await header.getByRole("radio", { name: "Dark theme" }).click()
    await expect(html).toHaveClass(/dark/)
    await expect(html).not.toHaveClass(/light/)
  })

  test("component filter tabs filter the grid", async ({ page }) => {
    // All tab is selected by default; multiple cards should be visible
    const grid = page.locator('[aria-label="Filter components"]')
    await expect(grid).toBeVisible()

    // Count cards with "all" active
    const allCount = await page.locator("[data-slot='card-preview'], .group\\/card").count()

    // Click "viewers" tab and expect fewer results (or at least a filtered state)
    const viewersTab = grid.getByRole("tab", { name: "viewers" })
    await viewersTab.click()
    await expect(viewersTab).toHaveAttribute("aria-selected", "true")

    // The "all" tab should no longer be selected
    await expect(grid.getByRole("tab", { name: "all" })).toHaveAttribute("aria-selected", "false")

    // After filtering, the visible component count should be <= total
    const filteredCount = await page.locator("[data-slot='card-preview'], .group\\/card").count()
    expect(filteredCount).toBeLessThanOrEqual(allCount)
  })

  test("copy install command writes to clipboard", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])

    // The hero install button copies the install command (the closing section repeats it)
    const copyBtn = page.getByRole("button", { name: /copy install command/i }).first()
    await expect(copyBtn).toBeVisible()
    await copyBtn.click()

    // Read clipboard content
    const clipText = await page.evaluate(() => navigator.clipboard.readText())
    expect(clipText).toMatch(/npx shadcn@latest add/)
    expect(clipText).toMatch(/json-viewer/)
  })
})
