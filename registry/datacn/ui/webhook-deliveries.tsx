"use client"

import * as React from "react"
import {
  CheckCircleIcon,
  CircleNotchIcon,
  ClockIcon,
  CopyIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  PaperPlaneRightIcon,
  WarningCircleIcon,
  XCircleIcon,
  XIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip"
import { JsonViewer } from "@/registry/datacn/ui/json-viewer"

// ---- Types ------------------------------------------------------------------

export type DeliveryStatus = "success" | "failed" | "pending" | "retrying"

export interface DeliveryAttempt {
  attemptNumber: number
  timestamp: string
  httpStatus?: number
  durationMs?: number
  error?: string
}

export interface WebhookDelivery {
  id: string
  event: string
  url: string
  status: DeliveryStatus
  httpStatus?: number
  attempts: number
  maxAttempts: number
  idempotencyKey?: string
  isDuplicate?: boolean
  payload: Record<string, unknown>
  responseBody?: string
  durationMs?: number | null
  createdAt: string
  lastAttemptAt?: string
  nextRetryAt?: string
  attemptLog?: DeliveryAttempt[]
}

export interface WebhookDeliveriesProps {
  deliveries: WebhookDelivery[]
  onResend?: (delivery: WebhookDelivery) => void | Promise<void>
  onSelect?: (delivery: WebhookDelivery) => void
  loading?: boolean
  emptyMessage?: string
  className?: string
}

// ---- Status meta ------------------------------------------------------------

type DeliveryTone = "success" | "error" | "warning" | "info"

type PhosphorWeight = "thin" | "light" | "regular" | "bold" | "fill" | "duotone"

interface DeliveryStatusMeta {
  label: string
  tone: DeliveryTone
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false"; weight?: PhosphorWeight }>
  spin?: boolean
}

const deliveryStatusMeta: Record<DeliveryStatus, DeliveryStatusMeta> = {
  success:  { label: "Delivered", tone: "success", icon: CheckCircleIcon },
  failed:   { label: "Failed",    tone: "error",   icon: XCircleIcon },
  retrying: { label: "Retrying",  tone: "warning",  icon: CircleNotchIcon, spin: true },
  pending:  { label: "Pending",   tone: "info",    icon: ClockIcon },
}

const toneClasses: Record<DeliveryTone, { badge: string; icon: string }> = {
  success: { badge: "bg-success/10 text-success border-success/20",   icon: "text-success" },
  error:   { badge: "bg-error/10 text-error border-error/20",         icon: "text-error" },
  warning: { badge: "bg-warning/10 text-warning border-warning/20",   icon: "text-warning" },
  info:    { badge: "bg-info/10 text-info border-info/20",            icon: "text-info" },
}

function DeliveryStatusBadge({ status, size = "md" }: { status: DeliveryStatus; size?: "sm" | "md" }) {
  const meta = deliveryStatusMeta[status]
  const tone = toneClasses[meta.tone]
  const Icon = meta.icon
  const sizeClasses = size === "sm"
    ? "h-5 gap-1 px-1.5 text-[11px]"
    : "h-6 gap-1.5 px-2 text-[12px]"
  const iconSize = size === "sm" ? "size-3" : "size-3.5"

  return (
    <span
      data-slot="delivery-status-badge"
      data-status={status}
      className={cn(
        "inline-flex items-center rounded-full border font-medium leading-none whitespace-nowrap",
        tone.badge,
        sizeClasses
      )}
    >
      <Icon
        aria-hidden
        weight="duotone"
        className={cn("shrink-0", tone.icon, iconSize, meta.spin && "animate-spin motion-reduce:animate-none")}
      />
      <span>{meta.label}</span>
      <span className="sr-only">(status: {meta.label})</span>
    </span>
  )
}

// ---- Formatting helpers -----------------------------------------------------

const UTC_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

function formatAbsoluteTime(iso: string): string {
  return UTC_FMT.format(new Date(iso)) + " UTC"
}

function formatRelativeTime(iso: string, now: number): string {
  const diffMs = now - new Date(iso).getTime()
  if (diffMs < 60_000) return "just now"
  if (diffMs < 3_600_000) return `${Math.round(diffMs / 60_000)}m ago`
  if (diffMs < 86_400_000) return `${Math.round(diffMs / 3_600_000)}h ago`
  return `${Math.round(diffMs / 86_400_000)}d ago`
}

function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return "-"
  if (ms < 1000) return `${ms}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`
  const m = Math.floor(ms / 60_000)
  const s = Math.round((ms % 60_000) / 1000)
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

const NOW_TICK_MS = 60_000
let nowSnapshot = 0
function subscribeNow(onChange: () => void) {
  const id = setInterval(() => { nowSnapshot = Date.now(); onChange() }, NOW_TICK_MS)
  return () => clearInterval(id)
}
function getNow() { if (nowSnapshot === 0) nowSnapshot = Date.now(); return nowSnapshot }
function getServerNow() { return null }
function useNow(): number | null {
  return React.useSyncExternalStore(subscribeNow, getNow, getServerNow)
}

// ---- Duplicate detection ---------------------------------------------------

function buildDuplicateSet(deliveries: WebhookDelivery[]): Set<string> {
  const keyCount = new Map<string, number>()
  for (const d of deliveries) {
    if (d.idempotencyKey) {
      keyCount.set(d.idempotencyKey, (keyCount.get(d.idempotencyKey) ?? 0) + 1)
    }
  }
  const dupes = new Set<string>()
  for (const d of deliveries) {
    if (d.isDuplicate || (d.idempotencyKey && (keyCount.get(d.idempotencyKey) ?? 0) > 1)) {
      dupes.add(d.id)
    }
  }
  return dupes
}

// ---- Skeleton ---------------------------------------------------------------

export function WebhookDeliveriesSkeleton() {
  return (
    <div data-slot="webhook-deliveries-skeleton" className="rounded-lg border bg-card overflow-hidden">
      <div className="flex h-10 items-center gap-2 border-b px-3">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-6 w-20" />
        <Skeleton className="ml-auto h-6 w-48" />
      </div>
      <div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 border-b px-3 py-2.5">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="ml-auto h-4 w-10" />
            <Skeleton className="h-4 w-10" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  )
}

// ---- Detail Sheet -----------------------------------------------------------

function AttemptTimeline({ attempts }: { attempts: DeliveryAttempt[] }) {
  const nowTs = useNow()
  const now = nowTs ?? 0
  if (attempts.length === 0) return <p className="text-sm text-muted-foreground">No attempts recorded.</p>

  return (
    <ol className="flex flex-col gap-2">
      {attempts.map((a) => (
        <li key={a.attemptNumber} className="flex items-start gap-3">
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-mono font-medium text-muted-foreground">
            {a.attemptNumber}
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-2">
              {a.httpStatus !== undefined && (
                <span className={cn(
                  "font-mono text-[12px] font-medium",
                  a.httpStatus >= 200 && a.httpStatus < 300 ? "text-success" : "text-error"
                )}>
                  {a.httpStatus}
                </span>
              )}
              {a.durationMs !== undefined && (
                <span className="font-mono text-[11px] text-muted-foreground">
                  {formatDuration(a.durationMs)}
                </span>
              )}
              <time
                dateTime={a.timestamp}
                title={formatAbsoluteTime(a.timestamp)}
                className="font-mono text-[11px] text-muted-foreground tabular-nums"
              >
                {now > 0
                  ? formatRelativeTime(a.timestamp, now)
                  : formatAbsoluteTime(a.timestamp)}
              </time>
            </div>
            {a.error && (
              <span className="text-[11px] text-error truncate">{a.error}</span>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}

interface DetailSheetProps {
  delivery: WebhookDelivery | null
  open: boolean
  onClose: () => void
  onResend?: (delivery: WebhookDelivery) => void | Promise<void>
  resending: boolean
  resendError: string | null
}

function DetailSheet({ delivery, open, onClose, onResend, resending, resendError }: DetailSheetProps) {
  if (!delivery) return null

  const responseData = delivery.responseBody
    ? (() => { try { return JSON.parse(delivery.responseBody) } catch { return delivery.responseBody } })()
    : null

  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-lg flex flex-col gap-0 p-0 overflow-y-auto">
        <SheetHeader className="border-b p-4 gap-1">
          <SheetTitle className="font-mono text-sm truncate">{delivery.event}</SheetTitle>
          <SheetDescription className="font-mono text-[11px] text-muted-foreground truncate">
            {delivery.url}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 p-4">
          {/* Summary row */}
          <div className="flex items-center gap-3 flex-wrap">
            <DeliveryStatusBadge status={delivery.status} />
            {delivery.httpStatus !== undefined && (
              <span className={cn(
                "inline-flex h-5 items-center rounded border px-1.5 font-mono text-[11px] font-medium",
                delivery.httpStatus >= 200 && delivery.httpStatus < 300
                  ? "border-success/20 bg-success/10 text-success"
                  : "border-error/20 bg-error/10 text-error"
              )}>
                HTTP {delivery.httpStatus}
              </span>
            )}
            <span className="text-[12px] text-muted-foreground">
              Attempt {delivery.attempts}/{delivery.maxAttempts}
            </span>
            {delivery.durationMs !== null && delivery.durationMs !== undefined && (
              <span className="font-mono text-[12px] text-muted-foreground">
                {formatDuration(delivery.durationMs)}
              </span>
            )}
          </div>

          {/* Idempotency key */}
          {delivery.idempotencyKey && (
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Idempotency Key
              </span>
              <span className="font-mono text-[12px] text-foreground break-all">
                {delivery.idempotencyKey}
              </span>
            </div>
          )}

          {/* Next retry */}
          {delivery.nextRetryAt && (
            <div className="flex items-center gap-2 rounded-md border border-warning/20 bg-warning/5 px-3 py-2">
              <ClockIcon className="size-3.5 shrink-0 text-warning" aria-hidden />
              <span className="text-[12px] text-warning">
                Next retry at {formatAbsoluteTime(delivery.nextRetryAt)}
              </span>
            </div>
          )}

          {/* Resend */}
          {onResend && (
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={resending}
                aria-label={`Send ${delivery.event} again`}
                onClick={() => void onResend(delivery)}
                className="self-start"
              >
                {resending ? (
                  <CircleNotchIcon className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden />
                ) : (
                  <PaperPlaneRightIcon className="size-3.5" aria-hidden />
                )}
                {resending ? "Sending…" : "Send again"}
              </Button>
              {resendError && (
                <p className="flex items-center gap-1.5 text-[12px] text-error" role="alert">
                  <WarningCircleIcon className="size-3.5 shrink-0" aria-hidden />
                  {resendError}
                </p>
              )}
            </div>
          )}

          {/* Attempt timeline */}
          {delivery.attemptLog && delivery.attemptLog.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Attempts
              </span>
              <AttemptTimeline attempts={delivery.attemptLog} />
            </div>
          )}

          {/* Request payload */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Request Payload
            </span>
            <JsonViewer
              data={delivery.payload}
              defaultExpanded={2}
              maxHeight={260}
              label="Request payload"
            />
          </div>

          {/* Response body */}
          {responseData !== null && (
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Response Body
              </span>
              {typeof responseData === "string" ? (
                <pre className="rounded-lg border bg-muted px-3 py-2.5 font-mono text-[12px] text-foreground overflow-x-auto whitespace-pre-wrap break-all">
                  {responseData}
                </pre>
              ) : (
                <JsonViewer
                  data={responseData}
                  defaultExpanded={2}
                  maxHeight={200}
                  label="Response body"
                />
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

// ---- Main component ---------------------------------------------------------

const ALL_STATUSES: DeliveryStatus[] = ["success", "failed", "retrying", "pending"]

export function WebhookDeliveries({
  deliveries,
  onResend,
  onSelect,
  loading = false,
  emptyMessage = "No webhook deliveries yet.",
  className,
}: WebhookDeliveriesProps) {
  const nowTs = useNow()
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<Set<DeliveryStatus>>(new Set())
  const [selected, setSelected] = React.useState<WebhookDelivery | null>(null)
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const [resending, setResending] = React.useState<string | null>(null)
  const [resendError, setResendError] = React.useState<string | null>(null)

  const duplicates = React.useMemo(() => buildDuplicateSet(deliveries), [deliveries])

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return deliveries.filter((d) => {
      if (statusFilter.size > 0 && !statusFilter.has(d.status)) return false
      if (q && !d.event.toLowerCase().includes(q) && !d.url.toLowerCase().includes(q)) return false
      return true
    })
  }, [deliveries, statusFilter, search])

  // Status counts for filter buttons — computed before any early returns so hook order is stable
  const statusCounts = React.useMemo(() => {
    const counts: Partial<Record<DeliveryStatus, number>> = {}
    for (const d of deliveries) counts[d.status] = (counts[d.status] ?? 0) + 1
    return counts
  }, [deliveries])

  function toggleStatus(s: DeliveryStatus) {
    setStatusFilter((prev) => {
      const next = new Set(prev)
      if (next.has(s)) next.delete(s)
      else next.add(s)
      return next
    })
  }

  function openDetail(d: WebhookDelivery) {
    setSelected(d)
    setSheetOpen(true)
    setResendError(null)
    onSelect?.(d)
  }

  async function handleResend(d: WebhookDelivery) {
    if (!onResend) return
    setResending(d.id)
    setResendError(null)
    try {
      await onResend(d)
    } catch (err) {
      setResendError(err instanceof Error ? err.message : "Send failed. Try again.")
    } finally {
      setResending(null)
    }
  }

  if (loading) return <WebhookDeliveriesSkeleton />

  const activeStatuses = ALL_STATUSES.filter((s) => (statusCounts[s] ?? 0) > 0)

  return (
    <TooltipProvider>
      <div data-slot="webhook-deliveries" className={cn("flex flex-col gap-0 overflow-hidden rounded-lg border bg-card text-card-foreground", className)}>
        {/* Toolbar */}
        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border/60 px-2">
          {/* Status filter chips */}
          <div className="flex items-center gap-1" role="group" aria-label="Filter by status">
            {activeStatuses.map((s) => {
              const meta = deliveryStatusMeta[s]
              const Icon = meta.icon
              const active = statusFilter.has(s)
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${active ? "Remove" : "Add"} ${meta.label} filter`}
                  onClick={() => toggleStatus(s)}
                  className={cn(
                    "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] font-medium transition-colors",
                    active
                      ? toneClasses[meta.tone].badge
                      : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className={cn("size-3", active ? toneClasses[meta.tone].icon : "")} aria-hidden />
                  {meta.label}
                </button>
              )
            })}
            {statusFilter.size > 0 && (
              <button
                type="button"
                aria-label="Clear status filters"
                onClick={() => setStatusFilter(new Set())}
                className="inline-flex h-6 items-center gap-0.5 rounded-full px-1.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <XIcon className="size-3" aria-hidden />
                Clear
              </button>
            )}
          </div>

          {/* Search */}
          <div className="relative ml-auto w-44">
            <MagnifyingGlassIcon
              className="pointer-events-none absolute left-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events, URLs"
              aria-label="Search webhook deliveries"
              className="h-6 pl-6 pr-6 font-mono text-[11px]"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                className="absolute right-1 top-1/2 -translate-y-1/2 grid size-4 place-items-center rounded text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-3" aria-hidden />
              </button>
            )}
          </div>

          {statusFilter.size > 0 || search ? (
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
              {filtered.length} of {deliveries.length}
            </span>
          ) : (
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
              {deliveries.length} {deliveries.length === 1 ? "delivery" : "deliveries"}
            </span>
          )}
        </div>

        {/* Table */}
        {filtered.length === 0 ? (
          <div className="flex min-h-32 flex-col items-center justify-center gap-2 p-6 text-center">
            <FunnelIcon className="size-6 text-muted-foreground/40" aria-hidden />
            <p className="text-sm text-muted-foreground">
              {deliveries.length === 0 ? emptyMessage : "No deliveries match the current filters."}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col" className="text-[11px]">Event</TableHead>
                <TableHead scope="col" className="text-[11px]">URL</TableHead>
                <TableHead scope="col" className="text-[11px]">Status</TableHead>
                <TableHead scope="col" className="text-[11px] text-right">HTTP</TableHead>
                <TableHead scope="col" className="text-[11px] text-right">Attempts</TableHead>
                <TableHead scope="col" className="text-[11px]">Last attempt</TableHead>
                <TableHead scope="col" className="text-[11px] text-right">Duration</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((d) => {
                const isDupe = duplicates.has(d.id)
                const isResending = resending === d.id
                return (
                  <TableRow
                    key={d.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`${d.event} webhook delivery, ${deliveryStatusMeta[d.status].label}`}
                    onClick={() => openDetail(d)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDetail(d) } }}
                    className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/60"
                  >
                    {/* Event */}
                    <TableCell className="max-w-[180px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="truncate font-mono text-[12px] text-foreground">{d.event}</span>
                        {isDupe && (
                          <span
                            title="Same idempotency key as another delivery"
                            className="inline-flex shrink-0 items-center gap-0.5 rounded border border-warning/30 bg-warning/10 px-1 py-px text-[10px] font-medium text-warning"
                          >
                            <CopyIcon className="size-2.5" aria-hidden />
                            Duplicate
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* URL with tooltip */}
                    <TableCell className="max-w-[200px]">
                      <Tooltip>
                        <TooltipTrigger>
                          <span className="block truncate font-mono text-[11px] text-muted-foreground max-w-[180px]">
                            {d.url}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" align="start">
                          <span className="font-mono text-[11px] break-all">{d.url}</span>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      <DeliveryStatusBadge status={d.status} size="sm" />
                    </TableCell>

                    {/* HTTP status */}
                    <TableCell className="text-right">
                      {d.httpStatus !== undefined ? (
                        <span className={cn(
                          "font-mono text-[12px] tabular-nums font-medium",
                          d.httpStatus >= 200 && d.httpStatus < 300 ? "text-success" : "text-error"
                        )}>
                          {d.httpStatus}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>

                    {/* Attempts */}
                    <TableCell className="text-right">
                      <span className="font-mono text-[12px] tabular-nums text-muted-foreground">
                        {d.attempts}/{d.maxAttempts}
                      </span>
                    </TableCell>

                    {/* Last attempt time */}
                    <TableCell>
                      {d.lastAttemptAt ? (
                        <time
                          dateTime={d.lastAttemptAt}
                          title={formatAbsoluteTime(d.lastAttemptAt)}
                          className="font-mono text-[12px] tabular-nums text-muted-foreground"
                        >
                          {nowTs !== null
                            ? formatRelativeTime(d.lastAttemptAt, nowTs)
                            : formatAbsoluteTime(d.lastAttemptAt)}
                        </time>
                      ) : (
                        <span className="text-muted-foreground font-mono text-[12px]">-</span>
                      )}
                    </TableCell>

                    {/* Duration */}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-mono text-[12px] tabular-nums text-muted-foreground">
                          {formatDuration(d.durationMs)}
                        </span>
                        {onResend && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            disabled={isResending}
                            aria-label={`Send ${d.event} again`}
                            onClick={(e) => { e.stopPropagation(); void handleResend(d) }}
                            className="shrink-0 opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
                          >
                            {isResending ? (
                              <CircleNotchIcon className="size-3 animate-spin motion-reduce:animate-none" aria-hidden />
                            ) : (
                              <PaperPlaneRightIcon className="size-3" aria-hidden />
                            )}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}

        {/* Detail sheet */}
        <DetailSheet
          delivery={selected}
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          onResend={onResend ? handleResend : undefined}
          resending={resending === selected?.id}
          resendError={resendError}
        />
      </div>
    </TooltipProvider>
  )
}
