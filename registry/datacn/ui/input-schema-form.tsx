"use client"

import * as React from "react"
import { CaretDownIcon, PlusIcon, XIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SchemaProperty {
  type?: string | string[]
  title?: string
  description?: string
  enum?: unknown[]
  enumTitles?: string[]
  /** Apify editor hint. */
  editor?: "textfield" | "textarea" | "json" | "javascript" | "requestListSources" | "stringList"
  prefill?: unknown
  default?: unknown
  minimum?: number
  maximum?: number
  minLength?: number
  maxLength?: number
  pattern?: string
  items?: SchemaProperty
  properties?: Record<string, SchemaProperty>
  required?: string[]
  /** Apify grouping. */
  sectionCaption?: string
  sectionDescription?: string
}

export interface JSONSchema7 {
  type?: string
  title?: string
  description?: string
  properties?: Record<string, SchemaProperty>
  required?: string[]
  schemaVersion?: number
}

export interface InputSchemaFormProps {
  /** JSON Schema draft-07 subset or Apify input_schema.json. */
  schema: JSONSchema7
  defaultValues?: Record<string, unknown>
  onChange?: (values: Record<string, unknown>) => void
  onSubmit?: (values: Record<string, unknown>) => void
  layout?: "default" | "compact"
  disabled?: boolean
  loading?: boolean
  className?: string
  submitLabel?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function InputSchemaFormSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="input-schema-form-skeleton"
      className={cn("flex flex-col gap-4", className)}
    >
      <span className="sr-only">Loading ...</span>
      {[3, 2].map((fieldCount, si) => (
        <div key={si} className="overflow-hidden rounded-lg border bg-card">
          {/* section header */}
          <div className="flex items-center gap-3 border-b px-4 py-3">
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-3 w-14 shrink-0" />
          </div>
          {/* fields */}
          <div className="flex flex-col gap-4 px-4 py-4">
            {Array.from({ length: fieldCount }).map((_, fi) => (
              <div key={fi} className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-9 w-full rounded-md" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getType(prop: SchemaProperty): string {
  const t = prop.type
  if (Array.isArray(t)) return t[0] ?? "string"
  return t ?? "string"
}

function getInitialValue(prop: SchemaProperty): unknown {
  const pf  = prop.prefill
  const def = prop.default
  const type = getType(prop)
  if (pf !== undefined) {
    if ((type === "object" || prop.editor === "json") && typeof pf === "object" && pf !== null) {
      return JSON.stringify(pf, null, 2)
    }
    return pf
  }
  if (def !== undefined) {
    if ((type === "object" || prop.editor === "json") && typeof def === "object" && def !== null) {
      return JSON.stringify(def, null, 2)
    }
    return def
  }
  if (type === "boolean") return false
  if (type === "array")   return []
  if (type === "object")  return "{}"
  return ""
}

function buildInitialValues(
  schema: JSONSchema7,
  overrides?: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  if (!schema.properties) return result
  for (const [key, prop] of Object.entries(schema.properties)) {
    result[key] = overrides?.[key] !== undefined ? overrides[key] : getInitialValue(prop)
  }
  return result
}

function validateField(
  schema: JSONSchema7,
  key: string,
  values: Record<string, unknown>,
): string | null {
  const prop = schema.properties?.[key]
  if (!prop) return null
  const value    = values[key]
  const label    = prop.title ?? key
  const type     = getType(prop)
  const required = new Set(schema.required ?? [])

  if (required.has(key)) {
    const isEmpty =
      value === undefined || value === null || value === "" ||
      (Array.isArray(value) && value.length === 0)
    if (isEmpty) return `${label} is required.`
  }

  if (typeof value === "string" && value !== "") {
    if (prop.minLength !== undefined && value.length < prop.minLength) {
      return `Minimum ${prop.minLength} characters required.`
    }
    if (prop.maxLength !== undefined && value.length > prop.maxLength) {
      return `Maximum ${prop.maxLength} characters allowed.`
    }
    if (prop.pattern) {
      try {
        if (!new RegExp(prop.pattern).test(value)) return "Value does not match the required pattern."
      } catch {}
    }
    if (type === "string" && prop.enum && !prop.enum.map(String).includes(value)) {
      return "Please select a valid option."
    }
  }

  const numValue =
    typeof value === "string" ? parseFloat(value) : typeof value === "number" ? value : NaN
  if (!isNaN(numValue) && (type === "integer" || type === "number")) {
    if (prop.minimum !== undefined && numValue < prop.minimum) return `Minimum value is ${prop.minimum}.`
    if (prop.maximum !== undefined && numValue > prop.maximum) return `Maximum value is ${prop.maximum}.`
  }

  return null
}

function validateAll(
  schema: JSONSchema7,
  values: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!schema.properties) return errors
  for (const key of Object.keys(schema.properties)) {
    const err = validateField(schema, key, values)
    if (err) errors[key] = err
  }
  return errors
}

function cleanOutput(
  schema: JSONSchema7,
  values: Record<string, unknown>,
): Record<string, unknown> {
  const required = new Set(schema.required ?? [])
  const output: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(values)) {
    const prop = schema.properties?.[key]
    const type = prop ? getType(prop) : "string"
    const isEmpty =
      value === "" || value === null || value === undefined ||
      (Array.isArray(value) && value.length === 0)
    if (!required.has(key) && isEmpty) continue
    if (typeof value === "string" && (type === "object" || prop?.editor === "json")) {
      try { output[key] = JSON.parse(value); continue } catch {}
    }
    output[key] = value
  }
  return output
}

interface Section {
  id: string
  caption?: string
  description?: string
  entries: Array<{ key: string; prop: SchemaProperty }>
}

function buildSections(schema: JSONSchema7): Section[] {
  if (!schema.properties) return []
  const sections: Section[]          = []
  const sectionMap = new Map<string, Section>()
  const defaultSection: Section      = { id: "_default", entries: [] }

  for (const [key, prop] of Object.entries(schema.properties)) {
    const caption = prop.sectionCaption
    if (!caption) {
      defaultSection.entries.push({ key, prop })
    } else {
      if (!sectionMap.has(caption)) {
        const s: Section = {
          id: `section-${caption.replace(/\s+/g, "-").toLowerCase()}`,
          caption,
          description: prop.sectionDescription,
          entries: [],
        }
        sectionMap.set(caption, s)
        sections.push(s)
      }
      sectionMap.get(caption)!.entries.push({ key, prop })
    }
  }

  if (defaultSection.entries.length > 0) return [defaultSection, ...sections]
  return sections
}

// ─── Component ────────────────────────────────────────────────────────────────

export function InputSchemaForm({
  schema,
  defaultValues,
  onChange,
  onSubmit,
  layout   = "default",
  disabled = false,
  loading  = false,
  className,
  submitLabel = "Submit",
}: InputSchemaFormProps) {
  const initialValues = React.useMemo(
    () => buildInitialValues(schema, defaultValues),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const [values,       setValues      ] = React.useState<Record<string, unknown>>(initialValues)
  const [errors,       setErrors      ] = React.useState<Record<string, string>>({})
  const [touched,      setTouched     ] = React.useState<Set<string>>(new Set())
  const sections  = React.useMemo(() => buildSections(schema), [schema])
  const required  = React.useMemo(() => new Set(schema.required ?? []),  [schema])
  const [openSections, setOpenSections] = React.useState<Set<string>>(
    () => new Set(sections.map((s) => s.id)),
  )

  // Notify parent with initial values on mount so live previews start populated
  const didMountRef = React.useRef(false)
  React.useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true
      onChange?.(initialValues)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const gap = layout === "compact" ? "gap-3" : "gap-4"

  const updateValue = React.useCallback(
    (key: string, value: unknown) => {
      setValues((prev) => {
        const next = { ...prev, [key]: value }
        onChange?.(next)
        return next
      })
      // Clear the error immediately when the user corrects a touched field
      setErrors((prev) => {
        if (!prev[key]) return prev
        const e = { ...prev }
        delete e[key]
        return e
      })
    },
    [onChange],
  )

  const handleBlur = React.useCallback(
    (key: string) => {
      setTouched((prev) => {
        const next = new Set(prev)
        next.add(key)
        return next
      })
      setValues((current) => {
        const err = validateField(schema, key, current)
        setErrors((prev) => {
          if (!err && !prev[key]) return prev
          const next = { ...prev }
          if (err) next[key] = err
          else delete next[key]
          return next
        })
        return current
      })
    },
    [schema],
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validateAll(schema, values)
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    onSubmit?.(cleanOutput(schema, values))
  }

  const handleReset = () => {
    setValues(initialValues)
    setErrors({})
    setTouched(new Set())
    onChange?.(initialValues)
  }

  const toggleSection = (id: string) => {
    setOpenSections((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Count errors per section for the badge
  const sectionErrorCount = (section: Section) =>
    section.entries.filter(({ key }) => !!errors[key]).length

  // Renders the input control for a field
  const renderInput = (key: string, prop: SchemaProperty, value: unknown, error?: string) => {
    const id    = `isf-${key}`
    const errId = `${id}-err`
    const descId = `${id}-desc`
    const descBy =
      [prop.description ? descId : "", error ? errId : ""].filter(Boolean).join(" ") || undefined
    const type = getType(prop)

    // ── Boolean ──
    if (type === "boolean") {
      return (
        <Switch
          id={id}
          checked={value === true}
          onCheckedChange={(checked) => updateValue(key, checked)}
          disabled={disabled}
          aria-required={required.has(key)}
          aria-describedby={descBy}
        />
      )
    }

    // ── Number / Integer ──
    if (type === "integer" || type === "number") {
      return (
        <Input
          id={id}
          type="number"
          value={value !== "" && value !== null && value !== undefined ? String(value) : ""}
          onChange={(e) => {
            const v = e.target.value
            if (v === "") { updateValue(key, ""); return }
            const n = type === "integer" ? parseInt(v, 10) : parseFloat(v)
            updateValue(key, isNaN(n) ? "" : n)
          }}
          onBlur={() => handleBlur(key)}
          min={prop.minimum}
          max={prop.maximum}
          step={type === "integer" ? 1 : "any"}
          disabled={disabled}
          aria-required={required.has(key)}
          aria-describedby={descBy}
          aria-invalid={!!error}
        />
      )
    }

    // ── Array ──
    if (type === "array") {
      const arr = Array.isArray(value) ? value : []

      if (prop.editor === "requestListSources") {
        const sources = arr as Array<{ url?: string }>
        return (
          <div className="flex flex-col gap-2">
            {sources.map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  type="url"
                  value={item.url ?? ""}
                  placeholder="https://example.com"
                  onChange={(e) => {
                    const next = [...sources]
                    next[i] = { ...next[i], url: e.target.value }
                    updateValue(key, next)
                  }}
                  onBlur={() => handleBlur(key)}
                  disabled={disabled}
                  aria-label={`URL ${i + 1}`}
                  className="flex-1"
                />
                <button
                  type="button"
                  aria-label={`Remove URL ${i + 1}`}
                  onClick={() => updateValue(key, sources.filter((_, j) => j !== i))}
                  disabled={disabled}
                  className="shrink-0 text-muted-foreground hover:text-error disabled:opacity-50"
                >
                  <XIcon className="size-4" />
                </button>
              </div>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => updateValue(key, [...sources, { url: "" }])}
              disabled={disabled}
              className="w-fit"
            >
              <PlusIcon className="mr-1 size-3.5" /> Add URL
            </Button>
          </div>
        )
      }

      if (prop.editor === "stringList") {
        return (
          <Textarea
            id={id}
            value={arr.join("\n")}
            onChange={(e) => {
              const lines = e.target.value === "" ? [] : e.target.value.split("\n")
              updateValue(key, lines)
            }}
            onBlur={() => handleBlur(key)}
            disabled={disabled}
            aria-required={required.has(key)}
            aria-describedby={descBy}
            placeholder="One item per line"
            className="min-h-20 resize-y font-mono text-[12.5px]"
          />
        )
      }

      const itemType = prop.items ? getType(prop.items) : "string"
      return (
        <div className="flex flex-col gap-2">
          {arr.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                type={itemType === "integer" || itemType === "number" ? "number" : "text"}
                value={item !== null && item !== undefined ? String(item) : ""}
                onChange={(e) => {
                  const next = [...arr]
                  next[i] =
                    itemType === "integer" || itemType === "number"
                      ? e.target.value === "" ? "" : Number(e.target.value)
                      : e.target.value
                  updateValue(key, next)
                }}
                disabled={disabled}
                aria-label={`Item ${i + 1}`}
                className="flex-1"
              />
              <button
                type="button"
                aria-label={`Remove item ${i + 1}`}
                onClick={() => updateValue(key, arr.filter((_, j) => j !== i))}
                disabled={disabled}
                className="shrink-0 text-muted-foreground hover:text-error disabled:opacity-50"
              >
                <XIcon className="size-4" />
              </button>
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => updateValue(key, [...arr, ""])}
            disabled={disabled}
            className="w-fit"
          >
            <PlusIcon className="mr-1 size-3.5" /> Add item
          </Button>
        </div>
      )
    }

    // ── Object ──
    if (type === "object") {
      const jsonStr =
        typeof value === "string"
          ? value
          : value !== undefined && value !== null
            ? JSON.stringify(value, null, 2)
            : "{}"
      return (
        <Textarea
          id={id}
          value={jsonStr}
          onChange={(e) => updateValue(key, e.target.value)}
          onBlur={() => handleBlur(key)}
          disabled={disabled}
          aria-required={required.has(key)}
          aria-describedby={descBy}
          aria-invalid={!!error}
          className="min-h-24 resize-y font-mono text-[12.5px]"
          placeholder="{}"
        />
      )
    }

    // ── String with enum ──
    if (prop.enum && prop.enum.length > 0) {
      return (
        <Select
          value={value !== undefined && value !== null && value !== "" ? String(value) : ""}
          onValueChange={(v) => { if (v != null) updateValue(key, v) }}
          disabled={disabled}
        >
          <SelectTrigger
            id={id}
            aria-required={required.has(key)}
            aria-describedby={descBy}
            aria-invalid={!!error}
          >
            <SelectValue placeholder="Select..." />
          </SelectTrigger>
          <SelectContent>
            {prop.enum.map((e, i) => (
              <SelectItem key={String(e)} value={String(e)}>
                {prop.enumTitles?.[i] ?? String(e)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    }

    const isLongText = prop.editor === "textarea" || prop.editor === "json" || prop.editor === "javascript"
    const isMono     = prop.editor === "json" || prop.editor === "javascript"

    if (isLongText) {
      return (
        <Textarea
          id={id}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => updateValue(key, e.target.value)}
          onBlur={() => handleBlur(key)}
          disabled={disabled}
          aria-required={required.has(key)}
          aria-describedby={descBy}
          aria-invalid={!!error}
          className={cn("min-h-24 resize-y text-[13px]", isMono && "font-mono text-[12.5px]")}
          placeholder={
            prop.editor === "json"
              ? "{}"
              : prop.editor === "javascript"
                ? "// JavaScript code"
                : undefined
          }
        />
      )
    }

    return (
      <Input
        id={id}
        type="text"
        value={typeof value === "string" ? value : ""}
        onChange={(e) => updateValue(key, e.target.value)}
        onBlur={() => handleBlur(key)}
        disabled={disabled}
        aria-required={required.has(key)}
        aria-describedby={descBy}
        aria-invalid={!!error}
      />
    )
  }

  if (loading) return <InputSchemaFormSkeleton className={className} />

  // Renders a full field row: label + input + description + error
  const renderField = (key: string, prop: SchemaProperty) => {
    const isRequired = required.has(key)
    const id    = `isf-${key}`
    const errId = `${id}-err`
    const descId = `${id}-desc`
    const error = errors[key]
    const type  = getType(prop)
    const label = prop.title ?? key

    if (type === "boolean") {
      return (
        <div key={key} className="flex items-center justify-between gap-4 py-0.5">
          <div>
            <label htmlFor={id} className="text-[13px] font-medium leading-none">
              {label}
              {isRequired && <span aria-hidden="true" className="ml-0.5 text-error">*</span>}
            </label>
            {prop.description && (
              <p id={descId} className="mt-0.5 text-[12px] text-muted-foreground">
                {prop.description}
              </p>
            )}
          </div>
          {renderInput(key, prop, values[key], error)}
        </div>
      )
    }

    return (
      <div key={key} className={cn("flex flex-col", layout === "compact" ? "gap-1" : "gap-1.5")}>
        <label htmlFor={id} className="text-[13px] font-medium leading-none">
          {label}
          {isRequired && <span aria-hidden="true" className="ml-0.5 text-error">*</span>}
        </label>
        {renderInput(key, prop, values[key], error)}
        {prop.description && (
          <p id={descId} className="text-[12px] text-muted-foreground">
            {prop.description}
          </p>
        )}
        {error && (
          <p id={errId} role="alert" className="text-[12px] text-error">
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={cn("flex flex-col gap-4", className)}
    >
      {sections.map((section) => {
        const errCount   = sectionErrorCount(section)
        const fieldCount = section.entries.length
        const isOpen     = openSections.has(section.id)

        return (
          <div key={section.id} className="overflow-hidden rounded-lg border bg-card">
            {section.caption && (
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                aria-expanded={isOpen}
                aria-controls={`${section.id}-content`}
                className="flex w-full items-center gap-3 border-b px-4 py-3 text-left hover:bg-muted/40"
              >
                <span className="text-[13px] font-medium flex-1">{section.caption}</span>
                <span className="text-[11px] text-muted-foreground">
                  {fieldCount} {fieldCount === 1 ? "field" : "fields"}
                </span>
                {errCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-error/10 px-1.5 py-px text-[10px] font-medium text-error">
                    {errCount}
                  </span>
                )}
                <CaretDownIcon
                  className={cn(
                    "size-4 text-muted-foreground transition-transform duration-150",
                    isOpen && "rotate-180",
                  )}
                  aria-hidden
                />
              </button>
            )}
            {(!section.caption || isOpen) && (
              <div
                id={`${section.id}-content`}
                className={cn("flex flex-col px-4 py-4", gap)}
              >
                {section.description && (
                  <p className="text-[12px] text-muted-foreground">{section.description}</p>
                )}
                {section.entries.map(({ key, prop }) => renderField(key, prop))}
              </div>
            )}
          </div>
        )
      })}

      {onSubmit && (
        <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-border/60 bg-background/90 px-1 py-3 backdrop-blur-sm">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={handleReset}
          >
            Reset
          </Button>
          <Button type="submit" disabled={disabled}>
            {submitLabel}
          </Button>
        </div>
      )}
    </form>
  )
}
