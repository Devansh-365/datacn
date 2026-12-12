"use client"

import * as React from "react"
import { ArrowLeftIcon, ClockIcon, DatabaseIcon, GearSixIcon, ListDashesIcon, PlayIcon, PulseIcon, SlidersHorizontalIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { CrawlProgress } from "@/registry/datacn/ui/crawl-progress"
import type { CrawlStats } from "@/registry/datacn/ui/crawl-progress"
import { CreditMeter } from "@/registry/datacn/ui/credit-meter"
import { RunStatusBadge } from "@/registry/datacn/ui/run-status-badge"
import type { RunStatus as BadgeRunStatus } from "@/registry/datacn/ui/run-status-badge"
import { RunsTable } from "@/registry/datacn/ui/runs-table"
import type { Run } from "@/registry/datacn/ui/runs-table"
import { Timeline } from "@/registry/datacn/ui/timeline"
import type { TimelineEvent, TimelineStatus } from "@/registry/datacn/ui/timeline"
import { LogViewer } from "@/registry/datacn/ui/log-viewer"
import type { LogLine, LogLevel } from "@/registry/datacn/ui/log-viewer"
import { JsonViewer } from "@/registry/datacn/ui/json-viewer"
import { DatasetTable } from "@/registry/datacn/ui/dataset-table"
import { DatasetDiff } from "@/registry/datacn/ui/dataset-diff"
import { CronBuilder } from "@/registry/datacn/ui/cron-builder"
import { InputSchemaForm } from "@/registry/datacn/ui/input-schema-form"
import type { JSONSchema7 } from "@/registry/datacn/ui/input-schema-form"

import apifyRunFixture from "@/content/fixtures/apify-run.json"
import runsFixture from "@/content/fixtures/runs.json"
import datasetFixture from "@/content/fixtures/dataset.json"
import timelineEventsFixture from "@/content/fixtures/timeline-events.json"
import logsFixture from "@/content/fixtures/logs.json"
import inputSchemaFixture from "@/content/fixtures/input-schema.json"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Panel = "overview" | "runs" | "datasets" | "schedules" | "settings"
type SimStatus = "IDLE" | "RUNNING" | "SUCCEEDED"

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const NAV_ITEMS: { id: Panel; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview",  label: "Overview",  icon: PulseIcon      },
  { id: "runs",      label: "Runs",       icon: ListDashesIcon    },
  { id: "datasets",  label: "Datasets",   icon: DatabaseIcon      },
  { id: "schedules", label: "Schedules",  icon: ClockIcon         },
  { id: "settings",  label: "Settings",   icon: GearSixIcon      },
]

const SIM_TOTAL = 1272
const SIM_FAILED = 12
const SIM_RETRIES = 37
const SIM_STEPS = 60
const SIM_INTERVAL_MS = 500

// Pre-built simulation timeline milestones (step index -> event)
const SIM_TIMELINE_MILESTONES: { step: number; event: Omit<TimelineEvent, "id"> }[] = [
  { step: 0,  event: { timestamp: "", title: "Run queued",            description: "Actor run entered the queue.",                                status: "info"    } },
  { step: 1,  event: { timestamp: "", title: "Run started",           description: "Worker allocated and actor container booting.",               status: "info"    } },
  { step: 3,  event: { timestamp: "", title: "Proxy pool ready",      description: "14 residential proxies assigned from the EU pool.",           status: "success" } },
  { step: 5,  event: { timestamp: "", title: "Crawl started",         description: "Request queue initialized with 1,200 seed URLs.",             status: "info"    } },
  { step: 10, event: { timestamp: "", title: "First items pushed",    description: "Initial batch of 50 items saved to the dataset.",             status: "success" } },
  { step: 25, event: { timestamp: "", title: "Retry spike detected",  description: "18% of requests retrying. Possible rate limiting.",           status: "warning" } },
  { step: 30, event: { timestamp: "", title: "403 errors on CDN",     description: "Target CDN returning 403 for 32 requests. Rotating proxies.", status: "error"   } },
  { step: 35, event: { timestamp: "", title: "Proxy rotation done",   description: "Switched to backup pool. Error rate back to 2%.",             status: "success" } },
  { step: 48, event: { timestamp: "", title: "75% complete",          description: "900 of 1,200 URLs processed at 112 req/min.",                  status: "running" } },
  { step: 55, event: { timestamp: "", title: "Dataset export started",description: "Exporting 1,272 items to CSV and JSON.",                       status: "info"    } },
]

// ---------------------------------------------------------------------------
// Data helpers
// ---------------------------------------------------------------------------

const INITIAL_RUNS: Run[] = runsFixture.map((r) => ({
  ...r,
  status: r.status as Run["status"],
}))

const INITIAL_TIMELINE: TimelineEvent[] = timelineEventsFixture.map((e) => ({
  ...e,
  status: e.status as TimelineStatus,
}))

const INITIAL_LOGS: LogLine[] = logsFixture.map((l) => ({
  timestamp: l.timestamp,
  level: l.level as LogLevel,
  message: l.message,
}))

// Previous dataset snapshot: mutated version for DatasetDiff
const PREV_DATASET = (datasetFixture as Record<string, unknown>[])
  .slice(0, -1)
  .map((item, i) => {
    if (i === 0) return { ...item, price: 149.99, inStock: false }
    if (i === 2) return { ...item, price: 289.99, rating: 3.8 }
    if (i === 5) return { ...item, inStock: true, price: Math.round(Number(item.price) * 108) / 100 }
    return item
  })

// ---------------------------------------------------------------------------
// Overview panel
// ---------------------------------------------------------------------------

function OverviewPanel({
  simStatus,
  crawlStats,
  rateHistory,
  runsList,
  timeline,
  onRunClick,
}: {
  simStatus: SimStatus
  crawlStats: CrawlStats
  rateHistory: number[]
  runsList: Run[]
  timeline: TimelineEvent[]
  onRunClick: (run: Run) => void
}) {
  return (
    <div className="flex flex-col gap-5 p-4">
      {/* Crawl progress */}
      <section>
        <h2 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Current run
        </h2>
        {simStatus === "IDLE" ? (
          <div className="flex h-20 items-center justify-center rounded-lg border border-dashed bg-muted/40">
            <p className="text-[13px] text-muted-foreground">No active run. Click Run again to start one.</p>
          </div>
        ) : (
          <CrawlProgress stats={crawlStats} history={rateHistory} />
        )}
      </section>

      {/* Credit meters */}
      <section>
        <h2 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Monthly usage
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <CreditMeter
            label="Compute"
            used={128.4}
            total={500}
            unit="CU"
            format="units"
            resetsOn="Jan 1"
          />
          <CreditMeter
            label="Residential proxy"
            used={1.84}
            total={10}
            unit="GB"
            format="units"
            warningThreshold={0.6}
            errorThreshold={0.85}
            resetsOn="Jan 1"
          />
        </div>
      </section>

      {/* Last run timeline + runs table */}
      <div className="grid gap-5">
        <section className="min-w-0">
          <h2 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Recent runs
          </h2>
          <RunsTable
            runs={runsList.slice(0, 5)}
            onRowClick={onRunClick}
          />
        </section>

        <section className="min-w-0">
          <h2 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Latest timeline
          </h2>
          <Timeline
            events={timeline.slice(-8)}
            maxHeight="300px"
          />
        </section>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Runs panel
// ---------------------------------------------------------------------------

function RunsPanel({
  runsList,
  selectedRunId,
  simStatus,
  timeline,
  liveLogs,
  onSelectRun,
  onBack,
}: {
  runsList: Run[]
  selectedRunId: string | null
  simStatus: SimStatus
  timeline: TimelineEvent[]
  liveLogs: LogLine[]
  onSelectRun: (run: Run) => void
  onBack: () => void
}) {
  if (selectedRunId !== null) {
    const isSimRun = selectedRunId.startsWith("sim-")
    const run = runsList.find((r) => r.id === selectedRunId)
    const detailTimeline = isSimRun ? timeline : INITIAL_TIMELINE
    const detailLogs = isSimRun ? liveLogs : INITIAL_LOGS
    const detailJson = isSimRun
      ? { ...apifyRunFixture, id: selectedRunId, status: run?.status ?? "SUCCEEDED" }
      : apifyRunFixture

    return (
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeftIcon className="size-3.5" />
            All runs
          </button>
          {run && (
            <span className="text-[13px] text-muted-foreground">/</span>
          )}
          {run && (
            <span className="text-[13px] font-mono text-foreground">{run.id}</span>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <section>
              <h2 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Timeline</h2>
              <Timeline events={detailTimeline} maxHeight="260px" />
            </section>
            <section>
              <h2 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Run object</h2>
              <JsonViewer data={detailJson} defaultExpanded={1} maxHeight="260px" />
            </section>
          </div>
          <section>
            <h2 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Logs
              {isSimRun && simStatus === "RUNNING" && (
                <span className="ml-2 inline-flex items-center gap-1 text-brand-text">
                  <span className="size-1.5 rounded-full bg-brand animate-pulse" />
                  live
                </span>
              )}
            </h2>
            <div style={{ maxHeight: "560px", overflow: "auto" }}>
              <LogViewer
                lines={detailLogs}
                follow={isSimRun && simStatus === "RUNNING"}
              />
            </div>
          </section>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <section>
        <h2 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          All runs
        </h2>
        <RunsTable runs={runsList} onRowClick={onSelectRun} />
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Datasets panel
// ---------------------------------------------------------------------------

function DatasetsPanel({ compareMode, onToggleCompare }: { compareMode: boolean; onToggleCompare: () => void }) {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Dataset items
        </h2>
        <button
          onClick={onToggleCompare}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors",
            compareMode
              ? "border-brand/30 bg-brand-soft text-brand-text"
              : "border-border bg-muted text-muted-foreground hover:text-foreground"
          )}
          aria-pressed={compareMode}
        >
          <SlidersHorizontalIcon className="size-3" />
          Compare with previous run
        </button>
      </div>

      {compareMode ? (
        <DatasetDiff
          original={PREV_DATASET}
          modified={datasetFixture}
          mode="split"
          maxHeight="520px"
        />
      ) : (
        <DatasetTable
          data={datasetFixture as Record<string, unknown>[]}
          exportable
          sortable
          filterable
          pagination={{ pageSize: 20 }}
          maxHeight="520px"
          exportFilename="dataset-2026-12-11"
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Schedules panel
// ---------------------------------------------------------------------------

function SchedulesPanel({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="p-4">
      <h2 className="mb-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Run schedule
      </h2>
      <CronBuilder value={value} onChange={onChange} showHumanReadable showNextRuns={5} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Settings panel
// ---------------------------------------------------------------------------

function SettingsPanel() {
  return (
    <div className="p-4">
      <h2 className="mb-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Scraper input
      </h2>
      <InputSchemaForm
        schema={inputSchemaFixture as unknown as JSONSchema7}
        defaultValues={apifyRunFixture.input as Record<string, unknown>}
        layout="default"
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function ScraperDashboard() {
  const [panel, setPanel] = React.useState<Panel>("overview")
  const [simStatus, setSimStatus] = React.useState<SimStatus>("IDLE")
  const [simHandled, setSimHandled] = React.useState(0)
  const [simRate, setSimRate] = React.useState(0)
  const [simHistory, setSimHistory] = React.useState<number[]>([])
  const [simStartedAt, setSimStartedAt] = React.useState<Date | null>(null)
  const [liveLogs, setLiveLogs] = React.useState<LogLine[]>([])
  const [liveTimeline, setLiveTimeline] = React.useState<TimelineEvent[]>(INITIAL_TIMELINE)
  const [runsList, setRunsList] = React.useState<Run[]>(INITIAL_RUNS)
  const [selectedRunId, setSelectedRunId] = React.useState<string | null>(null)
  const [compareMode, setCompareMode] = React.useState(false)
  const [cronValue, setCronValue] = React.useState("0 9 * * *")

  const simRef = React.useRef<{
    interval: ReturnType<typeof setInterval> | null
    step: number
    logIdx: number
    milestoneIdx: number
    startedAt: number
  }>({ interval: null, step: 0, logIdx: 0, milestoneIdx: 0, startedAt: 0 })

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      if (simRef.current.interval) clearInterval(simRef.current.interval)
    }
  }, [])

  function startRun() {
    if (simStatus === "RUNNING") return

    const now = new Date()
    setSimStatus("RUNNING")
    setSimHandled(0)
    setSimRate(0)
    setSimHistory([])
    setSimStartedAt(now)
    setLiveLogs([])
    setLiveTimeline([])

    simRef.current.step = 0
    simRef.current.logIdx = 0
    simRef.current.milestoneIdx = 0
    simRef.current.startedAt = now.getTime()

    simRef.current.interval = setInterval(() => {
      const step = ++simRef.current.step
      const progress = step / SIM_STEPS
      const handled = Math.min(Math.round(SIM_TOTAL * easeInOut(progress)), SIM_TOTAL)
      const elapsed = (Date.now() - simRef.current.startedAt) / 1000
      const rate = Math.max(10, Math.round((handled / elapsed) * 60))

      setSimHandled(handled)
      setSimRate(rate)
      setSimHistory((prev) => [...prev.slice(-19), rate])

      // Stream one log line per step
      if (simRef.current.logIdx < logsFixture.length) {
        const raw = logsFixture[simRef.current.logIdx++]
        setLiveLogs((prev) => [
          ...prev,
          { timestamp: raw.timestamp, level: raw.level as LogLevel, message: raw.message },
        ])
      }

      // Append timeline events at milestones
      const milestone = SIM_TIMELINE_MILESTONES[simRef.current.milestoneIdx]
      if (milestone && step >= milestone.step) {
        const ts = new Date().toISOString()
        setLiveTimeline((prev) => [
          ...prev,
          { id: `sim-${simRef.current.milestoneIdx}`, ...milestone.event, timestamp: ts },
        ])
        simRef.current.milestoneIdx++
      }

      // Completion
      if (handled >= SIM_TOTAL) {
        clearInterval(simRef.current.interval!)
        simRef.current.interval = null

        const finishedAt = new Date()
        const durationMs = finishedAt.getTime() - simRef.current.startedAt

        setSimStatus("SUCCEEDED")
        setLiveTimeline((prev) => [
          ...prev,
          {
            id: "sim-fin",
            timestamp: finishedAt.toISOString(),
            title: "Run finished",
            description: `${SIM_TOTAL - SIM_FAILED} items scraped. ${SIM_FAILED} failed. Duration: ${Math.round(durationMs / 1000)}s.`,
            status: "success" as TimelineStatus,
          },
        ])

        const newRun: Run = {
          id: `sim-${Date.now()}`,
          actorName: "getascraper/product-scraper",
          status: "SUCCEEDED",
          startedAt: new Date(simRef.current.startedAt).toISOString(),
          finishedAt: finishedAt.toISOString(),
          durationMs,
          itemCount: SIM_TOTAL - SIM_FAILED,
          costUsd: 0.49,
        }
        setRunsList((prev) => [newRun, ...prev])
      }
    }, SIM_INTERVAL_MS)
  }

  // Computed crawl stats for the progress widget
  const crawlStats: CrawlStats = {
    handled: simHandled,
    total: SIM_TOTAL,
    queued: Math.max(0, SIM_TOTAL - simHandled),
    failed: simStatus === "SUCCEEDED" ? SIM_FAILED : Math.round((simHandled / SIM_TOTAL) * SIM_FAILED),
    retries: Math.round((simHandled / SIM_TOTAL) * SIM_RETRIES),
    startedAt: simStartedAt ?? new Date(),
    ratePerMinute: simRate,
  }

  // Top bar badge status
  const badgeStatus: BadgeRunStatus =
    simStatus === "RUNNING"
      ? "RUNNING"
      : simStatus === "SUCCEEDED"
      ? "SUCCEEDED"
      : (runsList[0]?.status as BadgeRunStatus) ?? "SUCCEEDED"

  function handleRunRowClick(run: Run) {
    setSelectedRunId(run.id)
    setPanel("runs")
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-raised">
      {/* Top bar */}
      <header className="flex h-11 items-center justify-between border-b bg-card px-4">
        <div className="flex items-center gap-3">
          {/* Window chrome dots */}
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="size-2.5 rounded-full bg-foreground/10" />
            <span className="size-2.5 rounded-full bg-foreground/10" />
            <span className="size-2.5 rounded-full bg-foreground/10" />
          </div>
          <span className="hidden text-[13px] font-medium sm:block">getascraper/product-scraper</span>
          <RunStatusBadge status={badgeStatus} size="sm" />
        </div>
        <Button
          size="sm"
          variant="default"
          onClick={startRun}
          disabled={simStatus === "RUNNING"}
          className="h-7 gap-1.5 px-3 text-[12px]"
          aria-label="Run actor"
        >
          <PlayIcon className="size-3" aria-hidden />
          {simStatus === "RUNNING" ? "Running..." : "Run again"}
        </Button>
      </header>

      {/* Body */}
      <div className="flex flex-col md:flex-row">
        {/* Rail: desktop sidebar */}
        <nav
          aria-label="Dashboard navigation"
          className="hidden border-r md:block md:w-[190px] md:shrink-0"
        >
          <ul className="p-2" role="list">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <li key={id}>
                <button
                  onClick={() => { setPanel(id); setSelectedRunId(null) }}
                  className={cn(
                    "mb-0.5 flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-left transition-colors",
                    panel === id
                      ? "bg-brand-soft text-brand-text font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                  aria-current={panel === id ? "page" : undefined}
                >
                  <Icon className="size-3.5 shrink-0" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Tab bar: mobile */}
        <div
          className="flex overflow-x-auto border-b md:hidden"
          role="tablist"
          aria-label="Dashboard navigation"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={panel === id}
              onClick={() => { setPanel(id); setSelectedRunId(null) }}
              className={cn(
                "flex shrink-0 flex-col items-center gap-1 px-4 py-2.5 text-[11px] font-medium transition-colors",
                panel === id
                  ? "border-b-2 border-brand text-brand-text"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Panel content */}
        <main className="min-h-[520px] flex-1 overflow-auto" aria-label={`${panel} panel`}>
          {panel === "overview" && (
            <OverviewPanel
              simStatus={simStatus}
              crawlStats={crawlStats}
              rateHistory={simHistory}
              runsList={runsList}
              timeline={simStatus !== "IDLE" ? liveTimeline : INITIAL_TIMELINE}
              onRunClick={handleRunRowClick}
            />
          )}
          {panel === "runs" && (
            <RunsPanel
              runsList={runsList}
              selectedRunId={selectedRunId}
              simStatus={simStatus}
              timeline={liveTimeline}
              liveLogs={liveLogs}
              onSelectRun={(run) => setSelectedRunId(run.id)}
              onBack={() => setSelectedRunId(null)}
            />
          )}
          {panel === "datasets" && (
            <DatasetsPanel
              compareMode={compareMode}
              onToggleCompare={() => setCompareMode((v) => !v)}
            />
          )}
          {panel === "schedules" && (
            <SchedulesPanel value={cronValue} onChange={setCronValue} />
          )}
          {panel === "settings" && <SettingsPanel />}
        </main>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Smooth progress curve so the simulation feels natural. */
function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}
