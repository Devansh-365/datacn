import { getComponent, components } from "@/content/components"
import { categoryLabels } from "@/content/types"
import { makeOgImage, ogContentType, ogSize } from "@/lib/og"

export const size = ogSize
export const contentType = ogContentType

export function generateStaticParams() {
  return components.map((c) => ({ slug: c.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const c = getComponent(slug)
  if (!c) {
    return makeOgImage({ title: "Component not found", badge: "datacn" })
  }
  return makeOgImage({
    title: c.name,
    description: c.description,
    badge: categoryLabels[c.category],
  })
}
