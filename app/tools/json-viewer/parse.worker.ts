// Web Worker: parse JSON off the main thread for large inputs.
// Messages in:  { text: string }
// Messages out: { ok: true; value: unknown } | { ok: false; error: string }

self.addEventListener("message", (event: MessageEvent<{ text: string }>) => {
  const { text } = event.data
  try {
    const value = JSON.parse(text)
    self.postMessage({ ok: true, value })
  } catch (e) {
    self.postMessage({ ok: false, error: e instanceof Error ? e.message : "Invalid JSON" })
  }
})
