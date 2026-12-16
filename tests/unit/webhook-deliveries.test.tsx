import { describe, expect, it, vi } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { WebhookDeliveries, WebhookDeliveriesSkeleton } from "@/registry/datacn/ui/webhook-deliveries"
import type { WebhookDelivery } from "@/registry/datacn/ui/webhook-deliveries"

const baseDeliveries: WebhookDelivery[] = [
  {
    id: "wh_01",
    event: "run.succeeded",
    url: "https://hooks.example.com/notify",
    status: "success",
    httpStatus: 200,
    attempts: 1,
    maxAttempts: 3,
    idempotencyKey: "run_abc_succeeded",
    isDuplicate: false,
    payload: { event: "run.succeeded", runId: "run_abc" },
    responseBody: '{"ok":true}',
    durationMs: 243,
    createdAt: "2026-12-17T07:00:00.000Z",
    lastAttemptAt: "2026-12-17T07:00:00.000Z",
    attemptLog: [
      { attemptNumber: 1, timestamp: "2026-12-17T07:00:00.000Z", httpStatus: 200, durationMs: 243 },
    ],
  },
  {
    id: "wh_02",
    event: "run.failed",
    url: "https://hooks.acme.io/alerts",
    status: "failed",
    httpStatus: 503,
    attempts: 3,
    maxAttempts: 3,
    idempotencyKey: "run_def_failed",
    isDuplicate: false,
    payload: { event: "run.failed", runId: "run_def" },
    responseBody: '{"error":"unavailable"}',
    durationMs: 5000,
    createdAt: "2026-12-17T06:00:00.000Z",
    lastAttemptAt: "2026-12-17T06:10:00.000Z",
    attemptLog: [
      { attemptNumber: 1, timestamp: "2026-12-17T06:00:00.000Z", httpStatus: 503, durationMs: 1200, error: "503 Service Unavailable" },
      { attemptNumber: 2, timestamp: "2026-12-17T06:05:00.000Z", httpStatus: 503, durationMs: 1800, error: "503 Service Unavailable" },
      { attemptNumber: 3, timestamp: "2026-12-17T06:10:00.000Z", httpStatus: 503, durationMs: 2000, error: "503 Service Unavailable" },
    ],
  },
  {
    id: "wh_03",
    event: "dataset.updated",
    url: "https://api.pipeline.dev/webhooks",
    status: "retrying",
    httpStatus: 429,
    attempts: 2,
    maxAttempts: 5,
    idempotencyKey: "ds_ghi_updated",
    isDuplicate: false,
    payload: { event: "dataset.updated", datasetId: "ds_ghi" },
    durationMs: 892,
    createdAt: "2026-12-17T05:00:00.000Z",
    lastAttemptAt: "2026-12-17T05:05:00.000Z",
    nextRetryAt: "2026-12-17T05:15:00.000Z",
  },
  {
    id: "wh_04",
    event: "run.succeeded",
    url: "https://hooks.example.com/notify",
    status: "pending",
    attempts: 0,
    maxAttempts: 3,
    idempotencyKey: "run_jkl_succeeded",
    isDuplicate: false,
    payload: { event: "run.succeeded", runId: "run_jkl" },
    durationMs: null,
    createdAt: "2026-12-17T07:10:00.000Z",
  },
  // Duplicate pair: same idempotency key
  {
    id: "wh_05",
    event: "run.aborted",
    url: "https://hooks.corp.internal/notify",
    status: "success",
    httpStatus: 204,
    attempts: 1,
    maxAttempts: 3,
    idempotencyKey: "shared_dupe_key",
    isDuplicate: false,
    payload: { event: "run.aborted" },
    durationMs: 120,
    createdAt: "2026-12-17T04:00:00.000Z",
    lastAttemptAt: "2026-12-17T04:00:00.000Z",
  },
  {
    id: "wh_06",
    event: "run.aborted",
    url: "https://hooks.corp.internal/notify",
    status: "success",
    httpStatus: 204,
    attempts: 1,
    maxAttempts: 3,
    idempotencyKey: "shared_dupe_key",
    isDuplicate: true,
    payload: { event: "run.aborted" },
    durationMs: 118,
    createdAt: "2026-12-17T04:00:01.000Z",
    lastAttemptAt: "2026-12-17T04:00:01.000Z",
  },
]

describe("WebhookDeliveries", () => {
  it("renders all delivery statuses", () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} />)
    expect(screen.getAllByText("Delivered").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Failed").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Retrying").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Pending").length).toBeGreaterThan(0)
  })

  it("renders event names in table", () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} />)
    expect(screen.getAllByText("run.succeeded").length).toBeGreaterThan(0)
    expect(screen.getByText("run.failed")).toBeInTheDocument()
    expect(screen.getByText("dataset.updated")).toBeInTheDocument()
  })

  it("shows attempt counts", () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} />)
    // Multiple rows can share "1/3"; check at least one is present
    expect(screen.getAllByText("1/3").length).toBeGreaterThan(0)
    expect(screen.getAllByText("3/3").length).toBeGreaterThan(0)
    expect(screen.getAllByText("2/5").length).toBeGreaterThan(0)
  })

  it("shows HTTP status codes", () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} />)
    expect(screen.getAllByText("200").length).toBeGreaterThan(0)
    expect(screen.getAllByText("503").length).toBeGreaterThan(0)
  })

  it("flags duplicate deliveries with a Duplicate marker", () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} />)
    // Both wh_05 and wh_06 share idempotency key "shared_dupe_key"
    const dupeLabels = screen.getAllByText("Duplicate")
    expect(dupeLabels.length).toBeGreaterThanOrEqual(1)
  })

  it("calls onSelect when a row is clicked", async () => {
    const onSelect = vi.fn()
    render(<WebhookDeliveries deliveries={baseDeliveries} onSelect={onSelect} />)
    // Target a table row by its aria-label (includes "webhook delivery")
    const rows = screen.getAllByRole("button", { name: /webhook delivery/i })
    await userEvent.click(rows[0])
    expect(onSelect).toHaveBeenCalled()
  })

  it("opens detail sheet on row click", async () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} />)
    const rows = screen.getAllByRole("button").filter((el) => el.hasAttribute("aria-label") && (el.getAttribute("aria-label") ?? "").includes("webhook delivery"))
    await userEvent.click(rows[0])
    // Sheet title should appear
    await waitFor(() => {
      expect(screen.getAllByText("run.succeeded").length).toBeGreaterThan(1)
    })
  })

  it("calls onResend when Send again is clicked in the sheet", async () => {
    const onResend = vi.fn().mockResolvedValue(undefined)
    render(<WebhookDeliveries deliveries={baseDeliveries} onResend={onResend} />)
    // Open detail sheet for first row
    const rows = screen.getAllByRole("button").filter((el) => (el.getAttribute("aria-label") ?? "").includes("webhook delivery"))
    await userEvent.click(rows[0])
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /send.*again/i })).toBeInTheDocument()
    })
    await userEvent.click(screen.getByRole("button", { name: /send.*again/i }))
    await waitFor(() => expect(onResend).toHaveBeenCalledWith(baseDeliveries[0]))
  })

  it("shows resend error inline when onResend rejects", async () => {
    const onResend = vi.fn().mockRejectedValue(new Error("Network error"))
    render(<WebhookDeliveries deliveries={baseDeliveries} onResend={onResend} />)
    const rows = screen.getAllByRole("button").filter((el) => (el.getAttribute("aria-label") ?? "").includes("webhook delivery"))
    await userEvent.click(rows[0])
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /send.*again/i })).toBeInTheDocument()
    })
    await userEvent.click(screen.getByRole("button", { name: /send.*again/i }))
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Network error")
    })
  })

  it("filters by status when a status chip is clicked", async () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} />)
    // Click the "Failed" filter
    const failedBtn = screen.getByRole("button", { name: /add failed filter/i })
    await userEvent.click(failedBtn)
    // After filtering, only failed rows should be clickable as row buttons
    const rowButtons = screen.getAllByRole("button", { name: /webhook delivery/i })
    // All visible row buttons should be failed
    rowButtons.forEach((btn) => {
      expect(btn.getAttribute("aria-label")).toMatch(/failed/i)
    })
  })

  it("filters by search text across event and URL", async () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} />)
    const searchInput = screen.getByRole("textbox", { name: /search webhook deliveries/i })
    await userEvent.type(searchInput, "run.failed")
    await waitFor(() => {
      expect(screen.getByText("run.failed")).toBeInTheDocument()
      expect(screen.queryByText("dataset.updated")).not.toBeInTheDocument()
    })
  })

  it("shows empty state when deliveries array is empty", () => {
    render(<WebhookDeliveries deliveries={[]} />)
    expect(screen.getByText("No webhook deliveries yet.")).toBeInTheDocument()
  })

  it("respects custom emptyMessage", () => {
    render(<WebhookDeliveries deliveries={[]} emptyMessage="All quiet on the webhook front." />)
    expect(screen.getByText("All quiet on the webhook front.")).toBeInTheDocument()
  })

  it("renders WebhookDeliveriesSkeleton when loading is true", () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} loading />)
    expect(document.querySelector("[data-slot='webhook-deliveries-skeleton']")).toBeInTheDocument()
  })

  it("renders WebhookDeliveriesSkeleton standalone", () => {
    render(<WebhookDeliveriesSkeleton />)
    expect(document.querySelector("[data-slot='webhook-deliveries-skeleton']")).toBeInTheDocument()
  })

  it("status badges include sr-only text so color is not the only signal", () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} />)
    const srOnly = document.querySelectorAll(".sr-only")
    const statusTexts = Array.from(srOnly).map((el) => el.textContent ?? "")
    expect(statusTexts.some((t) => t.includes("Delivered"))).toBe(true)
  })

  it("renders column headers with correct accessible names", () => {
    render(<WebhookDeliveries deliveries={baseDeliveries} />)
    expect(screen.getByRole("columnheader", { name: /event/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /url/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /status/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /http/i })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: /attempts/i })).toBeInTheDocument()
  })
})
