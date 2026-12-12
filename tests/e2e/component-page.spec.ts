/**
 * Component page tests for /components/json-viewer (the live component):
 * - Preview and Code tabs switch
 * - Copy prompt button copies text containing the install command
 */
import { test, expect } from "@playwright/test"

test.describe("component page (json-viewer)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/components/json-viewer")
  })

  test("Preview and Code tabs switch", async ({ page }) => {
    // Preview tab should be active by default and preview content visible
    const previewTab = page.getByRole("tab", { name: "Preview" })
    const codeTab = page.getByRole("tab", { name: "Code" })

    await expect(previewTab).toBeVisible()
    await expect(codeTab).toBeVisible()

    // Preview is default; click Code tab and verify content switches
    await codeTab.click()
    // Base UI Tabs uses aria-selected on the trigger
    await expect(codeTab).toHaveAttribute("aria-selected", "true")

    // Code panel should contain a filename
    await expect(page.getByText("json-viewer.tsx")).toBeVisible()

    // Switch back to preview
    await previewTab.click()
    await expect(previewTab).toHaveAttribute("aria-selected", "true")
  })

  test("Copy prompt button copies text with install command", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])

    const copyPromptBtn = page.getByRole("button", { name: /copy prompt/i })
    await expect(copyPromptBtn).toBeVisible()
    await copyPromptBtn.click()

    const clipText = await page.evaluate(() => navigator.clipboard.readText())
    expect(clipText).toContain("npx shadcn@latest add @datacn/")
    expect(clipText).toMatch(/json-viewer/)
  })
})
