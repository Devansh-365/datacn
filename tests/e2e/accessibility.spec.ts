/**
 * Basic keyboard accessibility tests (no axe dependency).
 * Verifies the skip link is the first Tab stop on the page.
 */
import { test, expect } from "@playwright/test"

test.describe("accessibility", () => {
  test("Tab from body reaches skip link first", async ({ page }) => {
    await page.goto("/")

    // Focus the body element first to start from a clean slate
    await page.evaluate(() => (document.body as HTMLElement).focus())

    // Press Tab once — the first interactive element should be the skip link
    await page.keyboard.press("Tab")

    // The skip link should now be focused and visible
    const focused = page.locator(":focus")
    await expect(focused).toBeVisible()

    const href = await focused.getAttribute("href")
    expect(href).toBe("#main")

    const text = await focused.innerText()
    expect(text.toLowerCase()).toContain("skip")
  })

  test("skip link navigates to main content", async ({ page }) => {
    await page.goto("/")

    // Tab to skip link
    await page.evaluate(() => (document.body as HTMLElement).focus())
    await page.keyboard.press("Tab")

    // Activate it
    await page.keyboard.press("Enter")

    // Main element should now be in the viewport / focused
    const main = page.locator("#main")
    await expect(main).toBeVisible()
  })
})
