"use client"

import * as React from "react"
import { XIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UrlListInputProps {
  /** Initial list of URLs. */
  value?: string[]
  onChange?: (urls: string[]) => void
  /** Validate that each entry is an http(s) URL. Default: true. */
  validate?: boolean
  /** Maximum number of URLs accepted. */
  maxUrls?: number
  placeholder?: string
  disabled?: boolean
  loading?: boolean
  className?: string
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function UrlListInputSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-slot="url-list-input-skeleton"
      className={cn("flex flex-col gap-3", className)}
    >
      <span className="sr-only">Loading ...</span>
      {/* textarea placeholder */}
      <Skeleton className="h-28 w-full rounded-md" />
      {/* count chips row */}
      <div className="flex gap-1.5">
        <Skeleton className="h-5 w-14 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
    </div>
  )
}

interface ParseResult {
  valid: string[]
  invalid: Array<{ raw: string; reason: string }>
  duplicates: string[]
}

// Maximum chips rendered to keep the DOM fast with large paste lists.
const MAX_VISIBLE_CHIPS = 50

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim())
    return u.protocol === "http:" || u.protocol === "https:"
  } catch {
    return false
  }
}

function getInvalidReason(raw: string): string {
  try {
    const u = new URL(raw.trim())
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      return `Protocol must be http or https (got ${u.protocol.replace(":", "")})`
    }
  } catch {
    // fall through
  }
  return "Not a valid URL"
}

function parseText(text: string, validate: boolean): ParseResult {
  const tokens = text
    .split(/[\n,]+/)
    .map((t) => t.trim())
    .filter(Boolean)

  const seen       = new Set<string>()
  const valid:      string[]                             = []
  const invalid:    Array<{ raw: string; reason: string }> = []
  const duplicates: string[]                             = []

  for (const token of tokens) {
    if (validate && !isHttpUrl(token)) {
      invalid.push({ raw: token, reason: getInvalidReason(token) })
      continue
    }
    if (seen.has(token)) {
      if (!duplicates.includes(token)) duplicates.push(token)
    } else {
      seen.add(token)
      valid.push(token)
    }
  }

  return { valid, invalid, duplicates }
}

// ─── Hostname chip ────────────────────────────────────────────────────────────

function UrlChip({
  url,
  onRemove,
  disabled,
}: {
  url: string
  onRemove: () => void
  disabled?: boolean
}) {
  let hostname = url
  let path     = ""
  try {
    const u = new URL(url)
    hostname = u.hostname
    path     = u.pathname + u.search
    if (path === "/") path = ""
  } catch {}

  return (
    <li className="flex max-w-[320px] items-center gap-0 overflow-hidden rounded-md border border-border bg-control font-mono text-[11px]">
      <span className="shrink-0 pl-2 pr-0.5 text-foreground">{hostname}</span>
      {path && (
        <span className="max-w-[120px] truncate pr-1 text-muted-foreground">{path}</span>
      )}
      {!disabled && (
        <button
          type="button"
          aria-label={`Remove ${url}`}
          onClick={onRemove}
          className="ml-auto shrink-0 px-1.5 py-1 text-muted-foreground transition-[color,background-color] duration-150 hover:bg-surface-raised hover:text-foreground"
        >
          <XIcon className="size-3" aria-hidden />
        </button>
      )}
    </li>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

export function UrlListInput({
  value,
  onChange,
  validate   = true,
  maxUrls,
  placeholder = "https://example.com\nhttps://another.com",
  disabled    = false,
  loading     = false,
  className,
}: UrlListInputProps) {
  const [text, setText] = React.useState(() => (value ?? []).join("\n"))

  const { valid, invalid, duplicates } = React.useMemo(
    () => parseText(text, validate),
    [text, validate],
  )

  const cappedValid = maxUrls ? valid.slice(0, maxUrls) : valid
  const exceeded    = maxUrls !== undefined && valid.length > maxUrls

  const prevValidRef = React.useRef<string[]>([])
  React.useEffect(() => {
    if (
      prevValidRef.current.length !== cappedValid.length ||
      prevValidRef.current.some((u, i) => u !== cappedValid[i])
    ) {
      prevValidRef.current = cappedValid
      onChange?.(cappedValid)
    }
  }, [cappedValid, onChange])

  if (loading) return <UrlListInputSkeleton className={className} />

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value)
  }

  const removeUrl = (url: string) => {
    const lines = text.split("\n").filter((l) => l.trim() !== url.trim())
    setText(lines.join("\n"))
  }

  const totalTokens    = valid.length + invalid.length
  const visibleChips   = cappedValid.slice(0, MAX_VISIBLE_CHIPS)
  const hiddenCount    = cappedValid.length - visibleChips.length

  return (
    <div data-slot="url-list-input" className={cn("flex flex-col gap-3", className)}>
      <Textarea
        value={text}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        aria-label="URL list"
        aria-describedby="url-list-status"
        className="min-h-28 resize-y font-mono text-[12.5px]"
        spellCheck={false}
      />

      {/* Screen-reader summary */}
      <p
        id="url-list-status"
        aria-live="polite"
        aria-atomic
        className="sr-only"
      >
        {totalTokens === 0
          ? "Paste one URL per line, or separate with commas."
          : `${cappedValid.length} valid URL${cappedValid.length !== 1 ? "s" : ""}` +
            (duplicates.length > 0 ? `, ${duplicates.length} duplicate${duplicates.length !== 1 ? "s" : ""} removed` : "") +
            (invalid.length > 0 ? `, ${invalid.length} invalid line${invalid.length !== 1 ? "s" : ""} skipped` : "") +
            (exceeded ? ` (limit: ${maxUrls})` : "")}
      </p>

      {/* Count chips — visible summary */}
      {totalTokens > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {cappedValid.length > 0 && (
            <span className="inline-flex h-5 items-center rounded-full border border-success/30 bg-success/10 px-2 text-[11px] tabular-nums text-success">
              {cappedValid.length} valid
            </span>
          )}
          {duplicates.length > 0 && (
            <span className="inline-flex h-5 items-center rounded-full border border-warning/30 bg-warning/10 px-2 text-[11px] tabular-nums text-warning">
              {duplicates.length} duplicate{duplicates.length !== 1 ? "s" : ""}
            </span>
          )}
          {invalid.length > 0 && (
            <span className="inline-flex h-5 items-center rounded-full border border-error/30 bg-error/10 px-2 text-[11px] tabular-nums text-error">
              {invalid.length} invalid
            </span>
          )}
          {exceeded && (
            <span className="inline-flex h-5 items-center rounded-full border border-warning/30 bg-warning/10 px-2 text-[11px] tabular-nums text-warning">
              {valid.length - maxUrls!} over limit
            </span>
          )}
        </div>
      )}

      {/* URL chips */}
      {visibleChips.length > 0 && (
        <ul
          className="flex flex-wrap gap-1"
          aria-label={`${cappedValid.length} accepted URL${cappedValid.length !== 1 ? "s" : ""}`}
        >
          {visibleChips.map((url) => (
            <UrlChip
              key={url}
              url={url}
              onRemove={() => removeUrl(url)}
              disabled={disabled}
            />
          ))}
          {hiddenCount > 0 && (
            <li className="flex items-center rounded-md border border-border/60 bg-control px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
              +{hiddenCount} more
            </li>
          )}
        </ul>
      )}

      {/* Invalid lines with reasons */}
      {invalid.length > 0 && (
        <details className="rounded-md border border-error/30 bg-error/5">
          <summary className="cursor-pointer select-none px-3 py-2 text-[12px] text-error">
            {invalid.length} line{invalid.length !== 1 ? "s" : ""} skipped because they are not http or https URLs
          </summary>
          <ul className="border-t border-error/20 px-3 py-2 space-y-1">
            {invalid.map(({ raw, reason }) => (
              <li key={raw} className="flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-[11px] text-foreground break-all">{raw}</span>
                <span className="text-[11px] text-muted-foreground">{reason}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* Max URLs exceeded warning */}
      {exceeded && (
        <p role="alert" className="text-[12px] text-warning">
          Only the first {maxUrls} URLs will be used. {valid.length - maxUrls!} extra URL{valid.length - maxUrls! !== 1 ? "s" : ""} ignored.
        </p>
      )}
    </div>
  )
}
