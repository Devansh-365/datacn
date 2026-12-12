"use client"

import * as React from "react"
import { CheckIcon, CopyIcon, ArrowSquareOutIcon } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { BrandLogo, CLIENT_BRAND } from "@/components/site/brand-logos"

// ── Types ─────────────────────────────────────────────────────────────────────

export type McpClientId =
  | "claude-code"
  | "claude"
  | "cursor"
  | "vscode"
  | "windsurf"
  | "codex"
  | "chatgpt"
  | "v0"
  | "other"

const CLIENTS: { id: McpClientId; label: string }[] = [
  { id: "claude-code", label: "Claude Code" },
  { id: "cursor", label: "Cursor" },
  { id: "vscode", label: "VS Code" },
  { id: "windsurf", label: "Windsurf" },
  { id: "claude", label: "Claude" },
  { id: "codex", label: "Codex" },
  { id: "chatgpt", label: "ChatGPT" },
  { id: "v0", label: "v0" },
  { id: "other", label: "Any agent" },
]

// ── Sub-components ────────────────────────────────────────────────────────────

function SnippetLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
      {children}
    </p>
  )
}

function CodeSnippet({ code }: { code: string }) {
  const [copied, setCopied] = React.useState(false)

  async function copy() {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="group relative overflow-hidden rounded-md border border-border/60 bg-background">
      <pre className="overflow-x-auto p-3 font-mono text-[12.5px] leading-relaxed text-foreground">
        <code>{code}</code>
      </pre>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Copied" : "Copy"}
        className={cn(
          "absolute right-2 top-2 rounded p-1",
          "opacity-0 transition-opacity duration-150 group-hover:opacity-100",
          "text-muted-foreground hover:text-foreground",
          "focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
        )}
      >
        {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
      </button>
    </div>
  )
}

function StepNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[13px] leading-relaxed text-muted-foreground">
      {children}
    </p>
  )
}

// ── Client-specific setup panels ──────────────────────────────────────────────

function ClaudeCodeSetup({ mcpUrl }: { mcpUrl: string }) {
  const config = `{
  "mcpServers": {
    "datacn": {
      "type": "http",
      "url": "${mcpUrl}"
    }
  }
}`
  return (
    <div className="space-y-4">
      <div>
        <SnippetLabel>Terminal (one command)</SnippetLabel>
        <CodeSnippet code={`claude mcp add --transport http datacn ${mcpUrl}`} />
      </div>
      <div>
        <SnippetLabel>Or add to .mcp.json</SnippetLabel>
        <CodeSnippet code={config} />
      </div>
      <StepNote>
        Run <code className="rounded bg-surface-raised px-1 font-mono text-[12px] text-foreground">/mcp</code> inside Claude Code to confirm the server shows as connected.
      </StepNote>
    </div>
  )
}

function ClaudeSetup({ mcpUrl }: { mcpUrl: string }) {
  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {[
          "Open Settings (Cmd+, on desktop).",
          "Go to Integrations.",
          'Click "Add custom integration".',
          <>Enter name <code className="rounded bg-surface-raised px-1 font-mono text-[12px] text-foreground">datacn</code> and paste the URL below.</>,
        ].map((step, i) => (
          <li key={i} className="flex gap-2.5 text-[13px] text-muted-foreground">
            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft font-mono text-[11px] text-brand-text">
              {i + 1}
            </span>
            <span className="leading-relaxed">{step}</span>
          </li>
        ))}
      </ol>
      <div>
        <SnippetLabel>Endpoint URL</SnippetLabel>
        <CodeSnippet code={mcpUrl} />
      </div>
    </div>
  )
}

function CursorSetup({ mcpUrl }: { mcpUrl: string }) {
  const config = `{
  "mcpServers": {
    "datacn": {
      "url": "${mcpUrl}"
    }
  }
}`

  const deeplink = (() => {
    try {
      const encoded = btoa(JSON.stringify({ url: mcpUrl }))
      return `cursor://anysphere.cursor-deeplink/mcp/install?name=datacn&config=${encoded}`
    } catch {
      return null
    }
  })()

  return (
    <div className="space-y-4">
      <div>
        <SnippetLabel>Add to .cursor/mcp.json</SnippetLabel>
        <CodeSnippet code={config} />
      </div>
      {deeplink && (
        <div>
          <SnippetLabel>Or open in Cursor</SnippetLabel>
          <a
            href={deeplink}
            className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-card px-3 py-1.5 text-[13px] text-muted-foreground transition-colors hover:border-border hover:text-foreground"
          >
            <ArrowSquareOutIcon className="size-3.5" />
            Add to Cursor
          </a>
        </div>
      )}
    </div>
  )
}

function VsCodeSetup({ mcpUrl }: { mcpUrl: string }) {
  const config = `{
  "servers": {
    "datacn": {
      "type": "http",
      "url": "${mcpUrl}"
    }
  }
}`
  const cli = `code --add-mcp '{"name":"datacn","type":"http","url":"${mcpUrl}"}'`
  return (
    <div className="space-y-4">
      <div>
        <SnippetLabel>Add to .vscode/mcp.json</SnippetLabel>
        <CodeSnippet code={config} />
      </div>
      <div>
        <SnippetLabel>Or run in the terminal</SnippetLabel>
        <CodeSnippet code={cli} />
      </div>
      <StepNote>Requires VS Code 1.99 or later with agent mode enabled.</StepNote>
    </div>
  )
}

function WindsurfSetup({ mcpUrl }: { mcpUrl: string }) {
  const config = `{
  "mcpServers": {
    "datacn": {
      "serverUrl": "${mcpUrl}"
    }
  }
}`
  return (
    <div className="space-y-4">
      <div>
        <SnippetLabel>Edit ~/.codeium/windsurf/mcp_config.json</SnippetLabel>
        <CodeSnippet code={config} />
      </div>
      <StepNote>Restart Windsurf after saving. The server appears under Cascade.</StepNote>
    </div>
  )
}

function CodexSetup({ mcpUrl }: { mcpUrl: string }) {
  const config = `[mcp_servers.datacn]
url = "${mcpUrl}"`
  return (
    <div className="space-y-4">
      <div>
        <SnippetLabel>Add to ~/.codex/config.toml</SnippetLabel>
        <CodeSnippet code={config} />
      </div>
      <StepNote>
        Restart Codex, then run{" "}
        <code className="rounded bg-surface-raised px-1 font-mono text-[12px] text-foreground">codex mcp list</code>{" "}
        to check that datacn is there. You can also manage servers with{" "}
        <code className="rounded bg-surface-raised px-1 font-mono text-[12px] text-foreground">codex mcp</code>.
      </StepNote>
    </div>
  )
}

function ChatGptSetup({ mcpUrl }: { mcpUrl: string }) {
  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {[
          "In ChatGPT, open Settings, then Connectors (called Apps on newer accounts).",
          "Under Advanced settings, turn on Developer mode.",
          'Click "Create", name it datacn, paste the URL below, set authentication to none and confirm you trust it.',
          "In a chat, open the + menu, choose Developer mode and add datacn.",
        ].map((step, i) => (
          <li key={i} className="flex gap-2.5 text-[13px] text-muted-foreground">
            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft font-mono text-[11px] text-brand-text">
              {i + 1}
            </span>
            <span className="leading-relaxed">{step}</span>
          </li>
        ))}
      </ol>
      <div>
        <SnippetLabel>Endpoint URL</SnippetLabel>
        <CodeSnippet code={mcpUrl} />
      </div>
      <StepNote>Developer mode is on paid plans. In a work or school workspace, an admin may need to allow it first.</StepNote>
    </div>
  )
}

function V0Setup({ mcpUrl }: { mcpUrl: string }) {
  const config = `{
  "mcpServers": {
    "datacn": {
      "type": "http",
      "url": "${mcpUrl}"
    }
  }
}`
  return (
    <div className="space-y-4">
      <div>
        <SnippetLabel>Add to your project&apos;s .mcp.json</SnippetLabel>
        <CodeSnippet code={config} />
      </div>
      <StepNote>
        v0 reads .mcp.json from the project root. The server is available to all Vercel AI SDK agents in that project.
      </StepNote>
    </div>
  )
}

function OtherSetup({ mcpUrl }: { mcpUrl: string }) {
  const [copied, setCopied] = React.useState(false)
  const prompt = `Add an MCP server named "datacn" at ${mcpUrl} using your config format for Streamable HTTP transport.`

  async function copy() {
    await navigator.clipboard.writeText(prompt)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="space-y-4">
      <StepNote>
        Any MCP-compatible agent can connect via Streamable HTTP. Copy this prompt and paste it into your agent.
      </StepNote>
      <div>
        <SnippetLabel>Setup prompt</SnippetLabel>
        <div className="group relative overflow-hidden rounded-md border border-border/60 bg-background p-3">
          <p className="pr-8 text-[13px] leading-relaxed text-foreground">{prompt}</p>
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? "Copied" : "Copy prompt"}
            className={cn(
              "absolute right-2 top-2 rounded p-1",
              "opacity-0 transition-opacity duration-150 group-hover:opacity-100",
              "text-muted-foreground hover:text-foreground",
              "focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
            )}
          >
            {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
          </button>
        </div>
      </div>
      <div>
        <SnippetLabel>Or paste the URL directly</SnippetLabel>
        <CodeSnippet code={mcpUrl} />
      </div>
    </div>
  )
}

// ── Main picker ───────────────────────────────────────────────────────────────

export function McpClientPicker({ mcpUrl, defaultClient = "claude-code" }: {
  mcpUrl: string
  defaultClient?: McpClientId
}) {
  const [selected, setSelected] = React.useState<McpClientId>(defaultClient)

  const panels: Record<McpClientId, React.ReactNode> = {
    "claude-code": <ClaudeCodeSetup mcpUrl={mcpUrl} />,
    "claude": <ClaudeSetup mcpUrl={mcpUrl} />,
    "cursor": <CursorSetup mcpUrl={mcpUrl} />,
    "vscode": <VsCodeSetup mcpUrl={mcpUrl} />,
    "windsurf": <WindsurfSetup mcpUrl={mcpUrl} />,
    "codex": <CodexSetup mcpUrl={mcpUrl} />,
    "chatgpt": <ChatGptSetup mcpUrl={mcpUrl} />,
    "v0": <V0Setup mcpUrl={mcpUrl} />,
    "other": <OtherSetup mcpUrl={mcpUrl} />,
  }

  return (
    <div>
      {/* Segmented tab row */}
      <div
        role="tablist"
        aria-label="Choose your agent"
        className="flex flex-wrap gap-1 rounded-md border border-border/60 bg-control p-0.5"
      >
        {CLIENTS.map((client) => (
          <button
            key={client.id}
            role="tab"
            id={`mcp-tab-${client.id}`}
            aria-selected={selected === client.id}
            aria-controls={`mcp-panel-${client.id}`}
            type="button"
            onClick={() => setSelected(client.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[13px] transition-[color,background-color] duration-150",
              selected === client.id
                ? "bg-surface-raised text-foreground shadow-[0_0_0_1px_var(--border)]"
                : "text-muted-foreground hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
              "motion-safe:active:scale-[0.98]",
            )}
          >
            {CLIENT_BRAND[client.id] && <BrandLogo brand={CLIENT_BRAND[client.id]} className="size-3.5" />}
            {client.label}
          </button>
        ))}
      </div>

      {/* Setup panels */}
      <div className="mt-5">
        {CLIENTS.map((client) => (
          <div
            key={client.id}
            id={`mcp-panel-${client.id}`}
            role="tabpanel"
            aria-labelledby={`mcp-tab-${client.id}`}
            hidden={selected !== client.id}
          >
            {panels[client.id]}
          </div>
        ))}
      </div>
    </div>
  )
}
