"use client"

import * as React from "react"
import { InputSchemaForm, type JSONSchema7 } from "@/registry/datacn/ui/input-schema-form"
import { JsonViewer } from "@/registry/datacn/ui/json-viewer"
import schemaData from "@/content/fixtures/input-schema.json"

const schema = schemaData as unknown as JSONSchema7

export default function InputSchemaFormDemo() {
  const [output, setOutput] = React.useState<Record<string, unknown>>({})

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <InputSchemaForm
        schema={schema}
        onChange={setOutput}
        onSubmit={setOutput}
        submitLabel="Save settings"
      />
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground">Live output</p>
        <JsonViewer data={output} defaultExpanded={2} maxHeight={500} label="Form output" />
      </div>
    </div>
  )
}
