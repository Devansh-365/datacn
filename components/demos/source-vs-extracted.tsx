"use client"

import { SourceVsExtracted } from "@/registry/datacn/ui/source-vs-extracted"
import type { ExtractedField } from "@/registry/datacn/ui/source-vs-extracted"

// Inline SVG data URI of a mock product page (no external images needed).
const MOCK_PAGE_SVG = `<svg width="800" height="440" xmlns="http://www.w3.org/2000/svg" font-family="ui-sans-serif,system-ui,sans-serif">
  <rect width="800" height="440" fill="#f9fafb"/>
  <rect width="800" height="48" fill="#ffffff" stroke="#e5e7eb" stroke-width="1"/>
  <text x="24" y="30" fill="#111827" font-size="16" font-weight="700">shop.example.com</text>
  <text x="700" y="30" fill="#6b7280" font-size="13">p/7291</text>
  <rect x="24" y="72" width="236" height="336" rx="6" fill="#f3f4f6" stroke="#e5e7eb" stroke-width="1"/>
  <rect x="60" y="168" width="164" height="148" rx="4" fill="#e5e7eb"/>
  <text x="142" y="248" text-anchor="middle" fill="#9ca3af" font-size="13">product image</text>
  <text x="286" y="96" fill="#111827" font-size="20" font-weight="700">Mesh Office Chair</text>
  <text x="286" y="122" fill="#6b7280" font-size="13">Lumen</text>
  <text x="324" y="122" fill="#9ca3af" font-size="13"> · seating</text>
  <line x1="286" y1="134" x2="762" y2="134" stroke="#e5e7eb" stroke-width="1"/>
  <text x="286" y="166" fill="#111827" font-size="26" font-weight="700">$299.00</text>
  <text x="380" y="159" fill="#9ca3af" font-size="13" text-decoration="line-through">$349.00</text>
  <rect x="430" y="146" width="62" height="22" rx="11" fill="#dcfce7"/>
  <text x="461" y="161" text-anchor="middle" fill="#16a34a" font-size="12" font-weight="600">14% off</text>
  <rect x="286" y="181" width="104" height="26" rx="13" fill="#fee2e2"/>
  <text x="338" y="198" text-anchor="middle" fill="#dc2626" font-size="12">Out of stock</text>
  <line x1="286" y1="220" x2="762" y2="220" stroke="#e5e7eb" stroke-width="1"/>
  <text x="286" y="246" fill="#f59e0b" font-size="17">★★★★</text>
  <text x="358" y="246" fill="#d1d5db" font-size="17">★</text>
  <text x="380" y="246" fill="#374151" font-size="14" font-weight="600">4.3</text>
  <text x="406" y="246" fill="#6b7280" font-size="13"> (1,289 reviews)</text>
  <line x1="286" y1="263" x2="762" y2="263" stroke="#e5e7eb" stroke-width="1"/>
  <text x="286" y="286" fill="#6b7280" font-size="13">Brand</text>
  <text x="346" y="286" fill="#111827" font-size="13">Lumen</text>
  <text x="286" y="310" fill="#6b7280" font-size="13">Category</text>
  <text x="354" y="310" fill="#111827" font-size="13">seating</text>
  <text x="286" y="348" fill="#9ca3af" font-size="11">3 images · scraped 2026-12-11T09:00:00.000Z</text>
</svg>`

const SCREENSHOT = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(MOCK_PAGE_SVG)}`

const FIELDS: ExtractedField[] = [
  {
    key: "title",
    value: "Mesh Office Chair",
    box: { x: 35.5, y: 16.8, width: 59.5, height: 7.5 },
  },
  {
    key: "price",
    value: 299,
    box: { x: 35.5, y: 33.2, width: 13.5, height: 8.5 },
  },
  {
    key: "discount",
    value: "14% off",
    box: { x: 53.5, y: 33.2, width: 9, height: 8.5 },
  },
  {
    key: "inStock",
    value: false,
    box: { x: 35.5, y: 41, width: 14, height: 7 },
  },
  {
    key: "rating",
    value: 4.3,
    box: { x: 35.5, y: 52, width: 32, height: 7 },
  },
  {
    key: "reviews",
    value: 1289,
    box: { x: 50.5, y: 52, width: 25, height: 7 },
  },
  {
    key: "brand",
    value: "Lumen",
    box: { x: 43, y: 62, width: 8, height: 5.5 },
  },
  {
    key: "category",
    value: "seating",
  },
]

export default function SourceVsExtractedDemo() {
  return (
    <SourceVsExtracted
      screenshot={SCREENSHOT}
      fields={FIELDS}
      screenshotAlt="Mock product page for Mesh Office Chair"
    />
  )
}
