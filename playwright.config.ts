import { defineConfig, devices } from "@playwright/test"

const isCI = !!process.env.CI
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? (isCI ? "http://localhost:3100" : "http://localhost:3000")

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  reporter: "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    // grant clipboard permissions so copy tests work in headless Chromium
    permissions: ["clipboard-read", "clipboard-write"],
  },
  webServer: isCI
    ? {
        command: "pnpm build && pnpm start --port 3100",
        url: "http://localhost:3100",
        reuseExistingServer: false,
        timeout: 300_000,
      }
    : undefined,
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
})
