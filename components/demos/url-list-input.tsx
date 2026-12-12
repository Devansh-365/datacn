"use client"

import { UrlListInput } from "@/registry/datacn/ui/url-list-input"

export default function UrlListInputDemo() {
  return (
    <UrlListInput
      value={[
        "https://example.com/page-1",
        "https://scrapy.org",
        "https://apify.com",
      ]}
      maxUrls={20}
      onChange={(urls) => {
        // urls is the deduplicated, validated list
        void urls
      }}
    />
  )
}
