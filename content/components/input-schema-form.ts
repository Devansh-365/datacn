import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "input-schema-form",
  name: "Input Schema Form",
  description: "Turn a JSON Schema or Apify input schema into a validated settings form.",
  category: "forms",
  status: "live",
  wave: 1,
  files: ["registry/datacn/ui/input-schema-form.tsx"],
  dependencies: ["@phosphor-icons/react"],
  registryDependencies: ["button", "input", "select", "switch", "textarea", "label", "skeleton"],
  usage: `import { InputSchemaForm } from "@/components/ui/input-schema-form"

const schema = {
  type: "object",
  properties: {
    startUrls: { title: "Start URLs", type: "array", editor: "requestListSources" },
    maxPages:  { title: "Max pages",  type: "integer", minimum: 1 },
  },
  required: ["startUrls"],
}

export function MyForm() {
  return (
    <InputSchemaForm
      schema={schema}
      onSubmit={(values) => console.log(values)}
    />
  )
}`,
  props: [
    { name: "schema", type: "JSONSchema7", required: true, description: "JSON Schema draft-07 subset or Apify input_schema.json." },
    { name: "defaultValues", type: "Record<string, unknown>", description: "Override initial field values." },
    { name: "onChange", type: "(values: Record<string, unknown>) => void", description: "Called on every field change with the current form state." },
    { name: "onSubmit", type: "(values: Record<string, unknown>) => void", description: "Called on submit with clean output (empty optional fields omitted)." },
    { name: "layout", type: '"default" | "compact"', default: '"default"', description: "Compact reduces vertical spacing between fields." },
    { name: "disabled", type: "boolean", default: "false", description: "Disables all inputs." },
    { name: "submitLabel", type: "string", default: '"Submit"', description: "Label for the submit button. The button is hidden when onSubmit is not set." },
    { name: "loading", type: "boolean", default: "false", description: "Show a skeleton placeholder while the schema is loading." },
    { name: "className", type: "string", description: "Extra classes for the root element." },
  ],
  accessibility: [
    "Every input is linked to its label via htmlFor/id.",
    "Required fields carry aria-required and a visible asterisk (hidden from screen readers).",
    "Error messages are associated via aria-describedby and announced via role=alert.",
    "Collapsible sections expose aria-expanded on the toggle button.",
    "Array item remove buttons carry descriptive aria-labels.",
  ],
  whenToUse: [
    "Rendering actor or scraper configuration forms without writing each field by hand.",
    "Building a UI from an Apify input_schema.json at runtime.",
    "Any form driven by an external JSON Schema definition.",
  ],
  whenNotToUse: [
    "Highly custom forms where the schema structure does not match the UI you need.",
    "Very large schemas with hundreds of fields where performance matters. Consider splitting into multiple forms.",
  ],
  related: ["url-list-input", "cron-builder"],
}
