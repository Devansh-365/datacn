import { describe, expect, it, vi, beforeEach } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { fireEvent } from "@testing-library/react"

// jsdom stubs — cmdk calls these on list items
Element.prototype.scrollIntoView = vi.fn()

// ── Mocks (hoisted before imports) ───────────────────────────────────────────

const mockPush = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/",
}))

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "dark", setTheme: vi.fn() }),
}))

vi.mock("@/content/components", () => ({
  liveComponents: () => [
    {
      slug: "json-viewer",
      name: "JSON Viewer",
      category: "viewers",
      description: "Browse any JSON payload as a tree.",
      status: "live",
    },
    {
      slug: "dataset-diff",
      name: "Dataset Diff",
      category: "viewers",
      description: "Compare two dataset snapshots side by side.",
      status: "live",
    },
  ],
}))

vi.mock("@/content/blocks", () => ({
  blocks: [
    {
      slug: "run-detail",
      name: "Run Detail",
      description: "Run detail block.",
      files: [],
    },
  ],
}))

vi.mock("@/content/tools", () => ({
  tools: [
    {
      slug: "json-viewer",
      name: "JSON Viewer",
      title: "JSON Viewer Online",
      description: "Format and explore JSON.",
      component: "json-viewer",
    },
  ],
  isToolLive: () => true,
}))

vi.mock("@/content/docs", () => ({
  docsNav: [
    { slug: "", title: "Introduction" },
    { slug: "installation", title: "Installation" },
  ],
}))

vi.mock("@/content/types", () => ({
  categoryLabels: {
    viewers: "Viewers",
    tables: "Tables",
    forms: "Forms",
    monitoring: "Monitoring",
    adapters: "Adapters",
  },
}))

vi.mock("@/lib/site", () => ({
  site: { github: "https://github.com/datacn/datacn", url: "https://ui.getascraper.com" },
  installCommand: (slug: string) => `npx shadcn@latest add @datacn/${slug}`,
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn() },
}))

// ── Import after mocks ────────────────────────────────────────────────────────

import { CommandMenu } from "@/components/site/command-menu"

// ── Helpers ───────────────────────────────────────────────────────────────────

function openMenu() {
  fireEvent.keyDown(document, { key: "k", metaKey: true, bubbles: true })
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("CommandMenu", () => {
  beforeEach(() => {
    mockPush.mockClear()
    // Remove any dangling event listeners from previous tests
    // by cleaning up the DOM (handled by afterEach cleanup in setup.ts)
  })

  it("is closed by default and shows no search input", () => {
    render(<CommandMenu />)
    expect(screen.queryByPlaceholderText(/search/i)).not.toBeInTheDocument()
  })

  it("opens on Cmd+K and shows the search input", async () => {
    render(<CommandMenu />)
    openMenu()
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search/i)).toBeInTheDocument()
    })
  })

  it("opens on Ctrl+K", async () => {
    render(<CommandMenu />)
    fireEvent.keyDown(document, { key: "k", ctrlKey: true, bubbles: true })
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search/i)).toBeInTheDocument()
    })
  })

  it("filters components by name when searching", async () => {
    render(<CommandMenu />)
    openMenu()
    const input = await screen.findByPlaceholderText(/search/i)
    await userEvent.type(input, "dataset")
    await waitFor(() => {
      expect(screen.getByText("Dataset Diff")).toBeInTheDocument()
    })
  })

  it("navigates via router.push when a component item is clicked", async () => {
    render(<CommandMenu />)
    openMenu()
    const input = await screen.findByPlaceholderText(/search/i)
    // "Dataset Diff" only exists in the components mock — no duplicate in tools
    await userEvent.type(input, "dataset diff")
    const item = await screen.findByText("Dataset Diff")
    await userEvent.click(item)
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("dataset-diff"))
    })
  })

  it("shows an empty state for a query with no results", async () => {
    render(<CommandMenu />)
    openMenu()
    const input = await screen.findByPlaceholderText(/search/i)
    await userEvent.type(input, "xyznotacomponent")
    await waitFor(() => {
      expect(screen.getByText(/no results for/i)).toBeInTheDocument()
    })
  })

  it("shows the accessible title inside the dialog", async () => {
    render(<CommandMenu />)
    openMenu()
    await waitFor(() => {
      expect(screen.getByText("Search datacn")).toBeInTheDocument()
    })
  })
})
