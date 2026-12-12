import type { MetadataRoute } from "next"
import { components } from "@/content/components"
import { docsNav } from "@/content/docs"
import { tools } from "@/content/tools"
import { site } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}`, changeFrequency: "weekly", priority: 1, lastModified: now },
    { url: `${base}/components`, changeFrequency: "weekly", priority: 0.9, lastModified: now },
    { url: `${base}/tools`, changeFrequency: "monthly", priority: 0.8, lastModified: now },
    { url: `${base}/blocks`, changeFrequency: "monthly", priority: 0.8, lastModified: now },
    { url: `${base}/docs`, changeFrequency: "monthly", priority: 0.7, lastModified: now },
    { url: `${base}/demo/scraper-dashboard`, changeFrequency: "monthly", priority: 0.5, lastModified: now },
  ]

  const componentRoutes: MetadataRoute.Sitemap = components.map((c) => ({
    url: `${base}/components/${c.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.8,
    lastModified: now,
  }))

  const toolRoutes: MetadataRoute.Sitemap = tools.map((t) => ({
    url: `${base}/tools/${t.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.7,
    lastModified: now,
  }))

  const docsRoutes: MetadataRoute.Sitemap = docsNav
    .filter((d) => d.slug !== "")
    .map((d) => ({
      url: `${base}/docs/${d.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
      lastModified: now,
    }))

  return [...staticRoutes, ...componentRoutes, ...toolRoutes, ...docsRoutes]
}
