import { makeOgImage, ogContentType, ogSize } from "@/lib/og"

export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return makeOgImage({
    title: "JSON Viewer Online",
    description: "Paste or upload JSON, browse it as a tree, search keys and values, and copy paths. Runs in your browser.",
    badge: "Free tool",
  })
}
