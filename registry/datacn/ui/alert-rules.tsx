"use client"

import * as React from "react"
import {
  BellSlashIcon,
  ClockIcon,
  DiscordLogoIcon,
  EnvelopeIcon,
  GlobeIcon,
  PencilSimpleIcon,
  PlusIcon,
  SlackLogoIcon,
  TelegramLogoIcon,
  TrashIcon,
  WarningIcon,
  WebhooksLogoIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"

// ─── Types ────────────────────────────────────────────────────────────────────

export type AlertConditionType =
  | "run_failed"
  | "item_count_drop"
  | "field_fill_rate_below"
  | "run_duration_exceeded"
  | "cost_above"

export type AlertChannelKind = "slack" | "discord" | "telegram" | "email" | "webhook"

export interface AlertChannelTarget {
  kind: AlertChannelKind
  /** Channel name, chat ID, email address, or webhook URL */
  target: string
}

export interface AlertCondition {
  type: AlertConditionType
  /** Percentage (1–99) for item_count_drop and field_fill_rate_below */
  threshold?: number
  /** Field name for field_fill_rate_below */
  field?: string
  /** Number of trailing runs to compare against for item_count_drop */
  baselineWindow?: number
  /** Minutes for run_duration_exceeded; dollars for cost_above */
  value?: number
}

export interface AlertScope {
  /** True means all scrapers */
  all: boolean
  scraperIds: string[]
}

export interface AlertRule {
  id: string
  name: string
  enabled: boolean
  condition: AlertCondition
  scope: AlertScope
  channels: AlertChannelTarget[]
  /** Minimum minutes between consecutive alerts for this rule */
  cooldownMinutes: number
  /** ISO timestamp — alert is suppressed until this time (null = not muted) */
  mutedUntil: string | null
}

export interface Scraper {
  id: string
  name: string
}

export interface AlertRulesProps {
  /** Controlled value */
  value?: AlertRule[]
  /** Uncontrolled initial value */
  defaultValue?: AlertRule[]
  onChange?: (rules: AlertRule[]) => void
  /** Available fields for field_fill_rate_below condition */
  fields?: string[]
  /** Available scrapers for scope filtering */
  scrapers?: Scraper[]
  /** Which channel kinds to allow. Default: all */
  channels?: AlertChannelKind[]
  /** Called when user clicks "Send test". Owned by the host. */
  onTest?: (rule: AlertRule) => void
  readOnly?: boolean
  loading?: boolean
  className?: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ALL_CHANNEL_KINDS: AlertChannelKind[] = [
  "slack",
  "discord",
  "telegram",
  "email",
  "webhook",
]

const CONDITION_LABELS: Record<AlertConditionType, string> = {
  run_failed:            "Run failed",
  item_count_drop:       "Items drop below X% of median",
  field_fill_rate_below: "Field fill rate below N%",
  run_duration_exceeded: "Run takes longer than N minutes",
  cost_above:            "Cost above N",
}

const CHANNEL_LABELS: Record<AlertChannelKind, string> = {
  slack:    "Slack",
  discord:  "Discord",
  telegram: "Telegram",
  email:    "Email",
  webhook:  "Webhook",
}

const CHANNEL_PLACEHOLDERS: Record<AlertChannelKind, string> = {
  slack:    "#channel-name",
  discord:  "#channel-name",
  telegram: "Chat ID",
  email:    "alerts@example.com",
  webhook:  "https://hooks.example.com/…",
}

// ─── Pure helpers ─────────────────────────────────────────────────────────────

function makeId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `rule-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function formatCooldown(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} minute${minutes !== 1 ? "s" : ""}`
  }
  const hours = minutes / 60
  if (Number.isInteger(hours)) {
    return `${hours} hour${hours !== 1 ? "s" : ""}`
  }
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h} hr ${m} min`
}

function isMuted(rule: AlertRule): boolean {
  if (!rule.mutedUntil) return false
  return new Date(rule.mutedUntil) > new Date()
}

function channelSummary(channels: AlertChannelTarget[]): string {
  if (channels.length === 0) return "no channels"
  return channels
    .map((ch) => {
      const label = CHANNEL_LABELS[ch.kind]
      if (!ch.target.trim()) return label
      return `${label} ${ch.target.trim()}`
    })
    .join(", ")
}

// ─── describeRule (exported) ──────────────────────────────────────────────────

/**
 * Returns a plain-English summary of a rule.
 * Example: "Alert Slack #scrapers when items drop below 50% of the 7-run median,
 *           at most once every 2 hours"
 */
export function describeRule(rule: AlertRule): string {
  const { condition, channels, cooldownMinutes } = rule

  let conditionText: string
  switch (condition.type) {
    case "run_failed":
      conditionText = "a run fails"
      break
    case "item_count_drop": {
      const pct = condition.threshold ?? 50
      const window = condition.baselineWindow ?? 7
      conditionText = `items drop below ${pct}% of the ${window}-run median`
      break
    }
    case "field_fill_rate_below": {
      const field = condition.field ? `"${condition.field}"` : "a field"
      const pct = condition.threshold ?? 80
      conditionText = `${field} fill rate drops below ${pct}%`
      break
    }
    case "run_duration_exceeded": {
      const mins = condition.value ?? 30
      conditionText = `run takes longer than ${mins} minute${mins !== 1 ? "s" : ""}`
      break
    }
    case "cost_above": {
      const amount = condition.value ?? 1
      conditionText = `cost exceeds $${amount}`
      break
    }
    default:
      conditionText = "a condition is met"
  }

  const channelText = channelSummary(channels)
  const cooldownText = formatCooldown(cooldownMinutes)

  return `Alert ${channelText} when ${conditionText}, at most once every ${cooldownText}`
}

// ─── Validation ───────────────────────────────────────────────────────────────

interface RuleErrors {
  name?: string
  conditionThreshold?: string
  conditionField?: string
  conditionValue?: string
  channels?: string
}

function validateRule(rule: AlertRule): RuleErrors {
  const errors: RuleErrors = {}

  if (!rule.name.trim()) {
    errors.name = "Name is required."
  }

  const c = rule.condition
  if (c.type === "item_count_drop" || c.type === "field_fill_rate_below") {
    const t = c.threshold
    if (t === undefined || Number.isNaN(t) || t < 1 || t > 99) {
      errors.conditionThreshold = "Enter a percentage between 1 and 99."
    }
  }

  if (c.type === "field_fill_rate_below" && !c.field) {
    errors.conditionField = "Select a field."
  }

  if (c.type === "run_duration_exceeded" || c.type === "cost_above") {
    const v = c.value
    if (v === undefined || Number.isNaN(v) || v <= 0) {
      errors.conditionValue = "Enter a value greater than 0."
    }
  }

  if (rule.channels.length === 0) {
    errors.channels = "Add at least one channel."
  } else if (rule.channels.some((ch) => !ch.target.trim())) {
    errors.channels = "All channels need a destination."
  }

  return errors
}

function hasErrors(e: RuleErrors): boolean {
  return Object.values(e).some(Boolean)
}

// ─── Channel icon ─────────────────────────────────────────────────────────────

function ChannelIcon({
  kind,
  className,
}: {
  kind: AlertChannelKind
  className?: string
}) {
  const cls = cn("shrink-0", className)
  switch (kind) {
    case "slack":
      return <SlackLogoIcon className={cls} aria-hidden />
    case "discord":
      return <DiscordLogoIcon className={cls} aria-hidden />
    case "telegram":
      return <TelegramLogoIcon className={cls} aria-hidden />
    case "email":
      return <EnvelopeIcon className={cls} aria-hidden />
    case "webhook":
      return <WebhooksLogoIcon className={cls} aria-hidden />
    default:
      return <GlobeIcon className={cls} aria-hidden />
  }
}

// ─── Rule card ────────────────────────────────────────────────────────────────

function RuleCard({
  rule,
  readOnly,
  onToggleEnabled,
  onEdit,
  onDelete,
}: {
  rule: AlertRule
  readOnly: boolean
  onToggleEnabled: (id: string, enabled: boolean) => void
  onEdit: (rule: AlertRule) => void
  onDelete: (id: string) => void
}) {
  const muted = isMuted(rule)
  const summary = describeRule(rule)
  const switchId = `rule-enabled-${rule.id}`

  return (
    <article
      aria-label={`Alert rule: ${rule.name}`}
      className={cn(
        "flex flex-col gap-2 rounded-lg border bg-card px-4 py-3 text-[13px] transition-opacity",
        !rule.enabled && "opacity-60",
      )}
    >
      {/* Top row: name + toggle */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate font-medium text-foreground leading-none">
            {rule.name}
          </h3>
          {muted && (
            <Badge
              variant="outline"
              className="shrink-0 gap-1 text-[11px] text-muted-foreground"
            >
              <BellSlashIcon aria-hidden className="size-3" />
              Muted
            </Badge>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!readOnly && (
            <>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit rule ${rule.name}`}
                onClick={() => onEdit(rule)}
                className="size-7"
              >
                <PencilSimpleIcon aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete rule ${rule.name}`}
                onClick={() => onDelete(rule.id)}
                className="size-7 text-muted-foreground hover:text-error"
              >
                <TrashIcon aria-hidden />
              </Button>
            </>
          )}
          <Label
            htmlFor={switchId}
            className="sr-only"
          >
            {rule.enabled ? "Disable" : "Enable"} rule {rule.name}
          </Label>
          <Switch
            id={switchId}
            checked={rule.enabled}
            onCheckedChange={(checked) => onToggleEnabled(rule.id, checked)}
            disabled={readOnly}
            aria-label={`${rule.enabled ? "Disable" : "Enable"} rule ${rule.name}`}
          />
        </div>
      </div>

      {/* Summary line */}
      <p className="text-muted-foreground leading-snug">{summary}</p>

      {/* Channels + cooldown row */}
      <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
        {rule.channels.length > 0 && (
          <div
            className="flex items-center gap-1.5"
            aria-label={`Channels: ${rule.channels.map((c) => CHANNEL_LABELS[c.kind]).join(", ")}`}
          >
            {rule.channels.map((ch) => (
              <ChannelIcon key={ch.kind} kind={ch.kind} className="size-3.5" />
            ))}
          </div>
        )}
        <div className="flex items-center gap-1 text-[12px]">
          <ClockIcon aria-hidden className="size-3.5" />
          <span>Every {formatCooldown(rule.cooldownMinutes)}</span>
        </div>
      </div>
    </article>
  )
}

// ─── Rule editor ──────────────────────────────────────────────────────────────

function RuleEditor({
  draft,
  errors,
  fields,
  scrapers,
  allowedChannels,
  onTest,
  onDraftChange,
  onSave,
  onCancel,
}: {
  draft: AlertRule
  errors: RuleErrors
  fields: string[]
  scrapers: Scraper[]
  allowedChannels: AlertChannelKind[]
  onTest?: (rule: AlertRule) => void
  onDraftChange: (patch: Partial<AlertRule>) => void
  onSave: () => void
  onCancel: () => void
}) {
  const isNew = !draft.name && draft.channels.length === 0

  const patchCondition = (patch: Partial<AlertCondition>) => {
    onDraftChange({ condition: { ...draft.condition, ...patch } })
  }

  const patchScope = (patch: Partial<AlertScope>) => {
    onDraftChange({ scope: { ...draft.scope, ...patch } })
  }

  const toggleChannel = (kind: AlertChannelKind) => {
    const existing = draft.channels.find((c) => c.kind === kind)
    if (existing) {
      onDraftChange({ channels: draft.channels.filter((c) => c.kind !== kind) })
    } else {
      onDraftChange({ channels: [...draft.channels, { kind, target: "" }] })
    }
  }

  const setChannelTarget = (kind: AlertChannelKind, target: string) => {
    onDraftChange({
      channels: draft.channels.map((c) =>
        c.kind === kind ? { ...c, target } : c,
      ),
    })
  }

  const toggleScraper = (id: string, checked: boolean) => {
    const next = checked
      ? [...draft.scope.scraperIds, id]
      : draft.scope.scraperIds.filter((s) => s !== id)
    patchScope({ scraperIds: next })
  }

  // Cooldown editor state
  const [cooldownValue, setCooldownValue] = React.useState(() => {
    if (draft.cooldownMinutes % 60 === 0) {
      return String(draft.cooldownMinutes / 60)
    }
    return String(draft.cooldownMinutes)
  })
  const [cooldownUnit, setCooldownUnit] = React.useState<"minutes" | "hours">(
    draft.cooldownMinutes % 60 === 0 && draft.cooldownMinutes >= 60
      ? "hours"
      : "minutes",
  )

  const applyCooldown = (val: string, unit: "minutes" | "hours") => {
    const n = parseFloat(val)
    if (!isNaN(n) && n > 0) {
      onDraftChange({
        cooldownMinutes: unit === "hours" ? Math.round(n * 60) : Math.round(n),
      })
    }
  }

  const conditionType = draft.condition.type

  return (
    <>
      <SheetHeader className="border-b border-border/60">
        <SheetTitle>{isNew ? "New alert rule" : "Edit alert rule"}</SheetTitle>
        <SheetDescription>
          Define when to send an alert and where to send it.
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-5">
        {/* Rule name */}
        <fieldset className="flex flex-col gap-1.5">
          <Label htmlFor="rule-name" className="text-[12px] font-medium">
            Name
          </Label>
          <Input
            id="rule-name"
            value={draft.name}
            onChange={(e) => onDraftChange({ name: e.target.value })}
            placeholder="e.g. Product scraper health"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "rule-name-err" : undefined}
          />
          {errors.name && (
            <p id="rule-name-err" role="alert" className="text-[12px] text-error">
              {errors.name}
            </p>
          )}
        </fieldset>

        {/* Condition */}
        <fieldset className="flex flex-col gap-3">
          <legend className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Condition
          </legend>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="condition-type" className="text-[12px] font-medium">
              Trigger when
            </Label>
            <Select
              value={conditionType}
              onValueChange={(v) =>
                patchCondition({ type: v as AlertConditionType, threshold: undefined, field: undefined, value: undefined })
              }
            >
              <SelectTrigger id="condition-type" aria-label="Condition type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(CONDITION_LABELS) as [AlertConditionType, string][]).map(
                  ([type, label]) => (
                    <SelectItem key={type} value={type}>
                      {label}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Percentage threshold (item_count_drop, field_fill_rate_below) */}
          {(conditionType === "item_count_drop" ||
            conditionType === "field_fill_rate_below") && (
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="condition-threshold"
                className="text-[12px] font-medium"
              >
                {conditionType === "item_count_drop"
                  ? "Drop below (%)"
                  : "Fill rate below (%)"}
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="condition-threshold"
                  type="number"
                  min={1}
                  max={99}
                  value={
                    draft.condition.threshold !== undefined
                      ? String(draft.condition.threshold)
                      : ""
                  }
                  onChange={(e) =>
                    patchCondition({ threshold: parseFloat(e.target.value) })
                  }
                  placeholder="50"
                  className="w-24"
                  aria-invalid={!!errors.conditionThreshold}
                  aria-describedby={
                    errors.conditionThreshold ? "threshold-err" : undefined
                  }
                />
                <span className="text-muted-foreground">%</span>
              </div>
              {errors.conditionThreshold && (
                <p id="threshold-err" role="alert" className="text-[12px] text-error">
                  {errors.conditionThreshold}
                </p>
              )}
            </div>
          )}

          {/* Baseline window (item_count_drop) */}
          {conditionType === "item_count_drop" && (
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="baseline-window"
                className="text-[12px] font-medium"
              >
                Compare against trailing runs
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="baseline-window"
                  type="number"
                  min={1}
                  max={30}
                  value={
                    draft.condition.baselineWindow !== undefined
                      ? String(draft.condition.baselineWindow)
                      : ""
                  }
                  onChange={(e) =>
                    patchCondition({ baselineWindow: parseInt(e.target.value, 10) })
                  }
                  placeholder="7"
                  className="w-24"
                />
                <span className="text-muted-foreground">runs</span>
              </div>
            </div>
          )}

          {/* Field picker (field_fill_rate_below) */}
          {conditionType === "field_fill_rate_below" && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="condition-field" className="text-[12px] font-medium">
                Field
              </Label>
              {fields.length > 0 ? (
                <Select
                  value={draft.condition.field ?? ""}
                  onValueChange={(v) => patchCondition({ field: v ?? undefined })}
                >
                  <SelectTrigger
                    id="condition-field"
                    aria-label="Field to monitor"
                    aria-invalid={!!errors.conditionField}
                  >
                    <SelectValue placeholder="Select a field" />
                  </SelectTrigger>
                  <SelectContent>
                    {fields.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id="condition-field"
                  value={draft.condition.field ?? ""}
                  onChange={(e) => patchCondition({ field: e.target.value })}
                  placeholder="e.g. price"
                  aria-invalid={!!errors.conditionField}
                  aria-describedby={
                    errors.conditionField ? "field-err" : undefined
                  }
                />
              )}
              {errors.conditionField && (
                <p id="field-err" role="alert" className="text-[12px] text-error">
                  {errors.conditionField}
                </p>
              )}
            </div>
          )}

          {/* Numeric value (run_duration_exceeded, cost_above) */}
          {(conditionType === "run_duration_exceeded" ||
            conditionType === "cost_above") && (
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="condition-value"
                className="text-[12px] font-medium"
              >
                {conditionType === "run_duration_exceeded"
                  ? "Duration threshold (minutes)"
                  : "Cost threshold ($)"}
              </Label>
              <div className="flex items-center gap-2">
                {conditionType === "cost_above" && (
                  <span className="text-muted-foreground">$</span>
                )}
                <Input
                  id="condition-value"
                  type="number"
                  min={0}
                  step={conditionType === "cost_above" ? 0.01 : 1}
                  value={
                    draft.condition.value !== undefined
                      ? String(draft.condition.value)
                      : ""
                  }
                  onChange={(e) =>
                    patchCondition({ value: parseFloat(e.target.value) })
                  }
                  placeholder={
                    conditionType === "run_duration_exceeded" ? "30" : "1.00"
                  }
                  className="w-32"
                  aria-invalid={!!errors.conditionValue}
                  aria-describedby={
                    errors.conditionValue ? "value-err" : undefined
                  }
                />
                {conditionType === "run_duration_exceeded" && (
                  <span className="text-muted-foreground">minutes</span>
                )}
              </div>
              {errors.conditionValue && (
                <p id="value-err" role="alert" className="text-[12px] text-error">
                  {errors.conditionValue}
                </p>
              )}
            </div>
          )}
        </fieldset>

        {/* Scope */}
        {scrapers.length > 0 && (
          <fieldset className="flex flex-col gap-3">
            <legend className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Scope
            </legend>

            <label className="flex cursor-pointer items-center gap-2.5 min-h-[44px]">
              <Checkbox
                checked={draft.scope.all}
                onCheckedChange={(checked) =>
                  patchScope({ all: Boolean(checked), scraperIds: [] })
                }
                id="scope-all"
              />
              <span className="text-[13px]">All scrapers</span>
            </label>

            {!draft.scope.all && (
              <div
                className="flex flex-col gap-1 rounded-md border border-border/60 p-3"
                role="group"
                aria-label="Select scrapers"
              >
                {scrapers.map((s) => (
                  <label
                    key={s.id}
                    className="flex cursor-pointer items-center gap-2.5 py-1 min-h-[36px]"
                  >
                    <Checkbox
                      checked={draft.scope.scraperIds.includes(s.id)}
                      onCheckedChange={(checked) =>
                        toggleScraper(s.id, Boolean(checked))
                      }
                      id={`scope-scraper-${s.id}`}
                    />
                    <span className="text-[13px]">{s.name}</span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}

        {/* Channels */}
        <fieldset className="flex flex-col gap-3">
          <legend className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Channels
          </legend>

          {errors.channels && (
            <p role="alert" className="flex items-center gap-1.5 text-[12px] text-error">
              <WarningIcon aria-hidden className="size-3.5 shrink-0" />
              {errors.channels}
            </p>
          )}

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Channel selection">
            {allowedChannels.map((kind) => {
              const active = draft.channels.some((c) => c.kind === kind)
              return (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleChannel(kind)}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium transition-[color,background-color,border-color] duration-150",
                    active
                      ? "border-brand-soft bg-brand-soft text-brand-text"
                      : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                  )}
                >
                  <ChannelIcon kind={kind} className="size-3.5" />
                  {CHANNEL_LABELS[kind]}
                </button>
              )
            })}
          </div>

          {/* Target inputs for active channels */}
          {draft.channels.length > 0 && (
            <div className="flex flex-col gap-2">
              {draft.channels.map((ch) => {
                const hasError =
                  !!errors.channels && !ch.target.trim()
                return (
                  <div key={ch.kind} className="flex items-center gap-2">
                    <ChannelIcon kind={ch.kind} className="size-4 text-muted-foreground shrink-0" />
                    <Input
                      value={ch.target}
                      onChange={(e) => setChannelTarget(ch.kind, e.target.value)}
                      placeholder={CHANNEL_PLACEHOLDERS[ch.kind]}
                      aria-label={`${CHANNEL_LABELS[ch.kind]} destination`}
                      aria-invalid={hasError}
                      className="flex-1"
                    />
                  </div>
                )
              })}
            </div>
          )}
        </fieldset>

        {/* Cooldown */}
        <fieldset className="flex flex-col gap-1.5">
          <legend className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Cooldown
          </legend>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-[13px] text-muted-foreground">
              Alert at most once every
            </span>
            <Input
              type="number"
              min={1}
              value={cooldownValue}
              onChange={(e) => {
                setCooldownValue(e.target.value)
                applyCooldown(e.target.value, cooldownUnit)
              }}
              className="w-20"
              aria-label="Cooldown amount"
            />
            <Select
              value={cooldownUnit}
              onValueChange={(v) => {
                const unit = v as "minutes" | "hours"
                setCooldownUnit(unit)
                applyCooldown(cooldownValue, unit)
              }}
            >
              <SelectTrigger className="w-28" aria-label="Cooldown unit">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="minutes">minutes</SelectItem>
                <SelectItem value="hours">hours</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </fieldset>
      </div>

      <SheetFooter className="border-t border-border/60">
        {onTest && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onTest(draft)}
            className="mr-auto"
          >
            Send test
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" onClick={onSave}>
          Save rule
        </Button>
      </SheetFooter>
    </>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function AlertRulesSkeleton({ className }: { className?: string }) {
  return (
    <div
      data-slot="alert-rules-skeleton"
      className={cn("flex flex-col gap-3", className)}
      aria-label="Loading alert rules"
      aria-busy="true"
    >
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col gap-2 rounded-lg border bg-card px-4 py-3"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-[18px] w-8 rounded-full" />
          </div>
          <Skeleton className="h-3 w-72" />
          <div className="flex gap-1.5">
            <Skeleton className="size-3.5 rounded-sm" />
            <Skeleton className="size-3.5 rounded-sm" />
            <Skeleton className="h-3 w-24 rounded-sm" />
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

function makeNewRule(): AlertRule {
  return {
    id:             makeId(),
    name:           "",
    enabled:        true,
    condition:      { type: "run_failed" },
    scope:          { all: true, scraperIds: [] },
    channels:       [],
    cooldownMinutes: 60,
    mutedUntil:     null,
  }
}

export function AlertRules({
  value: valueProp,
  defaultValue,
  onChange,
  fields = [],
  scrapers = [],
  channels = ALL_CHANNEL_KINDS,
  onTest,
  readOnly = false,
  loading = false,
  className,
}: AlertRulesProps) {
  const isControlled = valueProp !== undefined

  const [internalRules, setInternalRules] = React.useState<AlertRule[]>(
    () => defaultValue ?? [],
  )

  const rules = isControlled ? valueProp : internalRules

  const updateRules = React.useCallback(
    (next: AlertRule[]) => {
      if (!isControlled) setInternalRules(next)
      onChange?.(next)
    },
    [isControlled, onChange],
  )

  // Editor state
  const [editorDraft, setEditorDraft] = React.useState<AlertRule | null>(null)
  const [editorErrors, setEditorErrors] = React.useState<RuleErrors>({})
  const editorOpen = editorDraft !== null

  const openNewRule = () => {
    setEditorDraft(makeNewRule())
    setEditorErrors({})
  }

  const openEditRule = (rule: AlertRule) => {
    setEditorDraft({ ...rule })
    setEditorErrors({})
  }

  const closeEditor = () => {
    setEditorDraft(null)
    setEditorErrors({})
  }

  const handleSave = () => {
    if (!editorDraft) return
    const errors = validateRule(editorDraft)
    if (hasErrors(errors)) {
      setEditorErrors(errors)
      return
    }
    const exists = rules.some((r) => r.id === editorDraft.id)
    const next = exists
      ? rules.map((r) => (r.id === editorDraft.id ? editorDraft : r))
      : [...rules, editorDraft]
    updateRules(next)
    closeEditor()
  }

  const handleDelete = (id: string) => {
    updateRules(rules.filter((r) => r.id !== id))
  }

  const handleToggleEnabled = (id: string, enabled: boolean) => {
    updateRules(rules.map((r) => (r.id === id ? { ...r, enabled } : r)))
  }

  if (loading) {
    return <AlertRulesSkeleton className={className} />
  }

  return (
    <Sheet
      open={editorOpen}
      onOpenChange={(open: boolean) => {
        if (!open) closeEditor()
      }}
    >
      <div
        data-slot="alert-rules"
        className={cn("flex flex-col gap-3", className)}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[13px] font-medium text-muted-foreground uppercase tracking-wide">
            Alert Rules
          </h2>
          {!readOnly && (
            <Button
              variant="outline"
              size="sm"
              onClick={openNewRule}
              className="gap-1.5"
            >
              <PlusIcon aria-hidden className="size-3.5" />
              Add rule
            </Button>
          )}
        </div>

        {/* Empty state */}
        {rules.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted">
              <BellSlashIcon aria-hidden className="size-5 text-muted-foreground" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-[13px] font-medium text-foreground">
                No alert rules yet
              </p>
              <p className="text-[12px] text-muted-foreground">
                Create a rule to get notified when a scraper breaks.
              </p>
            </div>
            {!readOnly && (
              <Button size="sm" onClick={openNewRule} className="gap-1.5 mt-1">
                <PlusIcon aria-hidden className="size-3.5" />
                Add rule
              </Button>
            )}
          </div>
        )}

        {/* Rule list */}
        {rules.length > 0 && (
          <div
            className="flex flex-col gap-2"
            role="list"
            aria-label="Alert rules"
          >
            {rules.map((rule) => (
              <div key={rule.id} role="listitem">
                <RuleCard
                  rule={rule}
                  readOnly={readOnly}
                  onToggleEnabled={handleToggleEnabled}
                  onEdit={openEditRule}
                  onDelete={handleDelete}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Editor sheet */}
      <SheetContent side="right" showCloseButton={false} className="flex flex-col p-0 sm:max-w-md">
        {editorDraft && (
          <RuleEditor
            draft={editorDraft}
            errors={editorErrors}
            fields={fields}
            scrapers={scrapers}
            allowedChannels={channels}
            onTest={onTest}
            onDraftChange={(patch) =>
              setEditorDraft((prev) => prev ? { ...prev, ...patch } : prev)
            }
            onSave={handleSave}
            onCancel={closeEditor}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
