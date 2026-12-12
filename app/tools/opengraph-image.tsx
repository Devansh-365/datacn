import { makeOgImage, ogContentType, ogSize } from "@/lib/og"

export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return makeOgImage({
    title: "Free data tools",
    description: "Browser-based tools for JSON, CSV and cron. Nothing is uploaded.",
    badge: "Tools",
  })
}
