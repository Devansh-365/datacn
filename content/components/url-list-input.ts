import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "url-list-input",
  name: "URL List Input",
  description: "Paste a pile of URLs and catch duplicates and typos before the crawl starts.",
  category: "forms",
  status: "live",
  wave: 2,
  files: ["registry/datacn/ui/url-list-input.tsx"],
  dependencies: ["@phosphor-icons/react"],
  registryDependencies: ["textarea", "skeleton"],
  usage: `import { UrlListInput } from "@/components/ui/url-list-input"

export function StartUrlsField() {
  return (
    <UrlListInput
      maxUrls={50}
      onChange={(urls) => console.log(urls)}
    />
  )
}`,
  props: [
    { name: "value", type: "string[]", description: "Initial list of URLs. Joined as the textarea's initial content." },
    { name: "onChange", type: "(urls: string[]) => void", description: "Called with the deduplicated valid URL list whenever the textarea changes." },
    { name: "validate", type: "boolean", default: "true", description: "Reject lines that are not valid http/https URLs." },
    { name: "maxUrls", type: "number", description: "Cap on the number of URLs passed to onChange. Extra URLs are silently ignored." },
    { name: "placeholder", type: "string", description: "Textarea placeholder." },
    { name: "disabled", type: "boolean", default: "false", description: "Disables the textarea and remove buttons." },
    { name: "loading", type: "boolean", default: "false", description: "Show a skeleton placeholder while data is loading." },
    { name: "className", type: "string", description: "Extra classes for the root element." },
  ],
  accessibility: [
    "The textarea carries aria-label and aria-describedby pointing to the status summary.",
    "The status summary (valid count, invalid count, duplicate count) is in an aria-live polite region.",
    "Each URL chip's remove button has an aria-label naming the URL being removed.",
    "The max-URL exceeded warning uses role=alert.",
    "Invalid lines are listed in a details/summary element so screen readers can expand and read them.",
  ],
  whenToUse: [
    "Collecting a list of start URLs for a scraper or crawler run.",
    "Any field that accepts an arbitrary number of URLs with basic validation.",
  ],
  whenNotToUse: [
    "Single URL input. Use a plain Input with type=url instead.",
    "Structured URL input where each entry needs extra metadata (label, selector, etc.). Use a dynamic array field in InputSchemaForm.",
  ],
  related: ["input-schema-form"],
}
