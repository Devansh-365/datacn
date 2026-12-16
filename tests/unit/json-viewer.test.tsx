import { describe, expect, it } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { JsonViewer, childPath } from "@/registry/datacn/ui/json-viewer"

const nested = { user: { profile: { contact: { email: "a@b.co", phone: null } } }, tags: ["x", "y"], n: 3, ok: true }

describe("JsonViewer", () => {
  it("renders a 50 property flat object", () => {
    const flat = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`key${i}`, i]))
    render(<JsonViewer data={flat} />)
    expect(screen.getAllByRole("treeitem")).toHaveLength(51)
  })

  it("expands and collapses nested nodes", async () => {
    render(<JsonViewer data={nested} defaultExpanded={1} />)
    expect(screen.queryByText("profile")).not.toBeInTheDocument()
    await userEvent.click(screen.getByText("user"))
    expect(screen.getByText("profile")).toBeInTheDocument()
    await userEvent.click(screen.getByText("user"))
    expect(screen.queryByText("profile")).not.toBeInTheDocument()
  })

  it("search finds email in a nested structure and expands its parents", async () => {
    render(<JsonViewer data={nested} defaultExpanded={1} />)
    await userEvent.type(screen.getByLabelText("Search JSON"), "email")
    expect(await screen.findByText("1 match")).toBeInTheDocument()
    expect(screen.getByText("email", { selector: "mark" })).toBeInTheDocument()
  })

  it("builds JSONPaths", () => {
    expect(childPath("$", "user")).toBe("$.user")
    expect(childPath("$.tags", 0)).toBe("$.tags[0]")
    expect(childPath("$", "odd key")).toBe('$["odd key"]')
  })

  it("copy path writes the JSONPath to the clipboard", async () => {
    render(<JsonViewer data={nested} defaultExpanded />)
    fireEvent.click(screen.getByLabelText("Copy path $.user.profile.contact.email"))
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("$.user.profile.contact.email")
  })

  it("supports arrow key navigation", () => {
    render(<JsonViewer data={nested} defaultExpanded={1} />)
    const tree = screen.getByRole("tree")
    fireEvent.keyDown(tree, { key: "ArrowDown" })
    fireEvent.keyDown(tree, { key: "ArrowRight" })
    expect(screen.getByText("profile")).toBeInTheDocument()
  })

  it("renders a 10k node document quickly with virtualization", () => {
    const big = Array.from({ length: 10_000 }, (_, i) => ({ i }))
    const t = performance.now()
    render(<JsonViewer data={big} defaultExpanded={1} virtualize={1000} />)
    expect(performance.now() - t).toBeLessThan(1000)
    expect(screen.queryAllByRole("treeitem").length).toBeLessThan(200)
  })
})

describe("JsonViewer loading", () => {
  it("renders skeleton when loading=true", () => {
    render(<JsonViewer data={{}} loading />)
    expect(screen.getByRole("status")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
  })

  it("renders content when loading is not set", () => {
    render(<JsonViewer data={{ key: "value" }} />)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(screen.getByRole("tree")).toBeInTheDocument()
  })
})

import { JsonViewerSkeleton } from "@/registry/datacn/ui/json-viewer"

describe("JsonViewerSkeleton", () => {
  it("has role=status and aria-busy=true", () => {
    render(<JsonViewerSkeleton />)
    const el = screen.getByRole("status")
    expect(el).toBeInTheDocument()
    expect(el).toHaveAttribute("aria-busy", "true")
  })
})
