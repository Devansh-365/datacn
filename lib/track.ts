// Client-side product events. Sent to /api/analytics (logged locally, forwarded when a sink is configured).
export type TrackEvent = "copy_install_command" | "copy_prompt" | "copy_code" | "tool_used"

export function track(name: TrackEvent, props: Record<string, string | undefined> = {}) {
  if (typeof window === "undefined") return
  try {
    const body = JSON.stringify({ name, props, path: window.location.pathname })
    if (navigator.sendBeacon) navigator.sendBeacon("/api/analytics", body)
    else void fetch("/api/analytics", { method: "POST", body, keepalive: true })
  } catch {
    // analytics must never break the UI
  }
}
