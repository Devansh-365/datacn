import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { InputSchemaForm, InputSchemaFormSkeleton, type JSONSchema7 } from "@/registry/datacn/ui/input-schema-form"

const basicSchema: JSONSchema7 = {
  type: "object",
  properties: {
    name: { title: "Name", type: "string" },
    age: { title: "Age", type: "integer", minimum: 0, maximum: 120 },
    active: { title: "Active", type: "boolean" },
    format: { title: "Format", type: "string", enum: ["json", "csv"], enumTitles: ["JSON", "CSV"] },
    notes: { title: "Notes", type: "string", editor: "textarea" },
    config: { title: "Config", type: "object", editor: "json", prefill: {} },
    tags: { title: "Tags", type: "array", editor: "stringList" },
    urls: { title: "URLs", type: "array", editor: "requestListSources" },
    score: { title: "Score", type: "number", minimum: 0, maximum: 10 },
    code: { title: "Code", type: "string", editor: "javascript" },
  },
  required: ["name"],
}

const apifySchema: JSONSchema7 = {
  type: "object",
  properties: {
    startUrls: {
      title: "Start URLs",
      type: "array",
      editor: "requestListSources",
      prefill: [{ url: "https://example.com" }],
      sectionCaption: "Target",
    },
    maxPages: {
      title: "Max pages",
      type: "integer",
      prefill: 50,
      sectionCaption: "Target",
    },
    outputFormat: {
      title: "Format",
      type: "string",
      enum: ["json", "csv"],
      sectionCaption: "Output",
    },
  },
  required: ["startUrls"],
}

describe("InputSchemaForm", () => {
  it("renders a form with 10+ fields from a standard JSON Schema", () => {
    render(<InputSchemaForm schema={basicSchema} />)
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/age/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/notes/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/config/i)).toBeInTheDocument()
  })

  it("renders an Apify input_schema.json with sectionCaption grouping", () => {
    render(<InputSchemaForm schema={apifySchema} />)
    expect(screen.getByText("Target")).toBeInTheDocument()
    expect(screen.getByText("Output")).toBeInTheDocument()
  })

  it("shows required validation error on submit when required field is empty", async () => {
    const onSubmit = vi.fn()
    render(<InputSchemaForm schema={basicSchema} onSubmit={onSubmit} />)
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    fireEvent.submit(document.querySelector("form")!)
    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument()
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("calls onSubmit with clean output when form is valid", async () => {
    const onSubmit = vi.fn()
    render(<InputSchemaForm schema={basicSchema} onSubmit={onSubmit} submitLabel="Go" />)
    await userEvent.type(screen.getByLabelText(/name/i), "Alice")
    await userEvent.click(screen.getByRole("button", { name: /go/i }))
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: "Alice" }))
    })
  })

  it("calls onChange on every field change", async () => {
    const onChange = vi.fn()
    render(<InputSchemaForm schema={basicSchema} onChange={onChange} />)
    await userEvent.type(screen.getByLabelText(/name/i), "B")
    expect(onChange).toHaveBeenCalled()
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(lastCall.name).toBe("B")
  })

  it("adds and removes items in a requestListSources array field", async () => {
    render(<InputSchemaForm schema={apifySchema} />)
    const addBtn = screen.getByRole("button", { name: /add url/i })
    await userEvent.click(addBtn)
    const urlInputs = screen.getAllByRole("textbox", { name: /url/i })
    // prefill adds 1, clicking add adds another
    expect(urlInputs.length).toBeGreaterThanOrEqual(2)
    const removeBtn = screen.getAllByRole("button", { name: /remove url/i })[0]
    await userEvent.click(removeBtn)
    expect(screen.getAllByRole("textbox", { name: /url/i }).length).toBeLessThan(urlInputs.length)
  })

  it("adds and removes items in a generic array field", async () => {
    const schema: JSONSchema7 = {
      type: "object",
      properties: {
        keywords: { title: "Keywords", type: "array", items: { type: "string" } },
      },
    }
    render(<InputSchemaForm schema={schema} />)
    await userEvent.click(screen.getByRole("button", { name: /add item/i }))
    expect(screen.getByRole("textbox", { name: /item 1/i })).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: /remove item 1/i }))
    expect(screen.queryByRole("textbox", { name: /item 1/i })).not.toBeInTheDocument()
  })

  it("initializes fields from prefill values", () => {
    render(<InputSchemaForm schema={apifySchema} />)
    const urlInput = screen.getByRole("textbox", { name: /url 1/i })
    expect((urlInput as HTMLInputElement).value).toBe("https://example.com")
  })

  it("applies defaultValues override over prefill", () => {
    render(
      <InputSchemaForm
        schema={apifySchema}
        defaultValues={{ maxPages: 999 }}
      />,
    )
    expect((screen.getByLabelText(/max pages/i) as HTMLInputElement).value).toBe("999")
  })

  it("collapsible sections can be toggled", async () => {
    render(<InputSchemaForm schema={apifySchema} />)
    const sectionBtn = screen.getByRole("button", { name: /target/i })
    expect(sectionBtn).toHaveAttribute("aria-expanded", "true")
    await userEvent.click(sectionBtn)
    expect(sectionBtn).toHaveAttribute("aria-expanded", "false")
  })

  it("renders skeleton when loading=true", () => {
    const { container } = render(<InputSchemaForm schema={basicSchema} loading />)
    expect(container.querySelector("[data-slot='input-schema-form-skeleton']")).not.toBeNull()
    expect(container.querySelector("[role='status']")).not.toBeNull()
    expect(screen.queryByLabelText(/name/i)).toBeNull()
  })

  it("renders content when loading is not set", () => {
    render(<InputSchemaForm schema={basicSchema} />)
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument()
  })
})

describe("InputSchemaFormSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    const { container } = render(<InputSchemaFormSkeleton />)
    const el = container.querySelector("[role='status']")
    expect(el).not.toBeNull()
    expect(el?.getAttribute("aria-busy")).toBe("true")
  })
})
