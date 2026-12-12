/**
 * JSON Viewer tool page (/tools/json-viewer):
 * - Sample button loads data and tree renders
 * - Search finds "status"
 * - Invalid JSON shows the error alert
 */
import { test, expect } from "@playwright/test"

test.describe("json-viewer tool", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tools/json-viewer")
  })

  test("Sample button loads data and tree renders rows", async ({ page }) => {
    // Before sample: tree should be empty / textarea empty
    const sampleBtn = page.getByRole("button", { name: /sample/i })
    await expect(sampleBtn).toBeVisible()
    await sampleBtn.click()

    // After loading sample, tree items should appear
    await expect(page.getByRole("tree")).toBeVisible()
    const rows = page.getByRole("treeitem")
    await expect(rows.first()).toBeVisible()
    await expect(rows).not.toHaveCount(0)
  })

  test("search finds 'status' and shows match count", async ({ page }) => {
    // Load sample first
    await page.getByRole("button", { name: /sample/i }).click()

    // Find the search input inside the JSON viewer
    const searchInput = page.getByLabel("Search JSON")
    await expect(searchInput).toBeVisible()
    await searchInput.fill("status")

    // Should show at least 1 match
    const matchCount = page.getByText(/\d+ match/)
    await expect(matchCount).toBeVisible()
  })

  test("invalid JSON shows error alert", async ({ page }) => {
    // Type invalid JSON into the textarea
    const textarea = page.locator("textarea")
    await expect(textarea).toBeVisible()
    await textarea.fill("{bad json}")

    // Error alert should appear — filter out the Next.js route announcer (also role=alert)
    const alert = page.locator('[role="alert"]').filter({ hasText: /Expected|Unexpected|Invalid|JSON/i })
    await expect(alert).toBeVisible()
  })
})
