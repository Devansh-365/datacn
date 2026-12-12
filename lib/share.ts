// Shareable URLs: small payloads are deflated and stored in the URL hash, so they never reach a server.
const MAX_SHARE_BYTES = 10_000

function toBase64Url(bytes: Uint8Array) {
  let s = ""
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(s: string) {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"))
  return Uint8Array.from(b, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

export async function encodeShare(text: string): Promise<string | null> {
  const raw = new TextEncoder().encode(text)
  if (raw.byteLength > MAX_SHARE_BYTES) return null
  return toBase64Url(await pipe(raw, new CompressionStream("deflate-raw")))
}

export async function decodeShare(hash: string): Promise<string | null> {
  try {
    return new TextDecoder().decode(await pipe(fromBase64Url(hash), new DecompressionStream("deflate-raw")))
  } catch {
    return null
  }
}
