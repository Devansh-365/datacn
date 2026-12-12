import { makeOgImage, ogContentType, ogSize } from "@/lib/og"
import { site } from "@/lib/site"

export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return makeOgImage({
    title: "Data UI for pipelines and scrapers",
    description: site.description,
    badge: "datacn",
  })
}
