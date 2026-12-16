import { describe, expect, it, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { buildLatLngFn, buildGeoJSON, ResultsMap, ResultsMapSkeleton } from "@/registry/datacn/ui/results-map"

// ---------------------------------------------------------------------------
// Mock maplibre-gl (jsdom has no WebGL)
// ---------------------------------------------------------------------------

const mockMap = {
  addControl: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
  remove: vi.fn(),
  getSource: vi.fn(),
  addSource: vi.fn(),
  addLayer: vi.fn(),
  getCanvas: vi.fn(() => ({ style: {} })),
  setCenter: vi.fn(),
  setZoom: vi.fn(),
  fitBounds: vi.fn(),
  setStyle: vi.fn(),
  getStyle: vi.fn(() => ({ name: "test" })),
  easeTo: vi.fn(),
  queryRenderedFeatures: vi.fn(() => []),
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  isStyleLoaded: vi.fn(() => true),
  project: vi.fn(() => ({ x: 100, y: 100 })),
}

const mockPopup = {
  setLngLat: vi.fn().mockReturnThis(),
  setDOMContent: vi.fn().mockReturnThis(),
  addTo: vi.fn().mockReturnThis(),
  remove: vi.fn(),
  on: vi.fn(),
}

vi.mock("maplibre-gl", () => ({
  default: {
    Map: vi.fn(() => mockMap),
    Popup: vi.fn(() => mockPopup),
    AttributionControl: vi.fn(),
    LngLatBounds: vi.fn(() => ({ extend: vi.fn() })),
  },
  Map: vi.fn(() => mockMap),
  Popup: vi.fn(() => mockPopup),
  AttributionControl: vi.fn(),
  LngLatBounds: vi.fn(() => ({ extend: vi.fn() })),
}))

// Mock the CSS import
vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}))

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const rows = [
  { id: "a", name: "Alpha Cafe", city: "Seattle", lat: 47.61, lng: -122.33, rating: 4.5 },
  { id: "b", name: "Beta Brew", city: "Austin", lat: 30.27, lng: -97.74, rating: 4.1 },
  { id: "c", name: "Gamma Grind", city: "Denver", lat: 39.74, lng: -104.99, rating: 4.8 },
]

const rowsWithMissing = [
  ...rows,
  { id: "d", name: "No Location", city: "Unknown", lat: null, lng: null, rating: 3.9 },
  { id: "e", name: "Also Missing", city: "Unknown", rating: 4.0 },
]

// ---------------------------------------------------------------------------
// Pure helper tests (no DOM needed)
// ---------------------------------------------------------------------------

describe("buildLatLngFn", () => {
  it("reads lat/lng from default field names", () => {
    const fn = buildLatLngFn()
    expect(fn({ lat: 47.61, lng: -122.33 })).toEqual({ lat: 47.61, lng: -122.33 })
  })

  it("reads lat/lng from custom field names", () => {
    const fn = buildLatLngFn(undefined, "latitude", "longitude")
    expect(fn({ latitude: 30.27, longitude: -97.74 })).toEqual({ lat: 30.27, lng: -97.74 })
  })

  it("returns null for null values", () => {
    const fn = buildLatLngFn()
    expect(fn({ lat: null, lng: null })).toBeNull()
  })

  it("returns null for missing keys", () => {
    const fn = buildLatLngFn()
    expect(fn({ name: "foo" })).toBeNull()
  })

  it("returns null for out-of-range latitude", () => {
    const fn = buildLatLngFn()
    expect(fn({ lat: 91, lng: 0 })).toBeNull()
    expect(fn({ lat: -91, lng: 0 })).toBeNull()
  })

  it("returns null for out-of-range longitude", () => {
    const fn = buildLatLngFn()
    expect(fn({ lat: 0, lng: 181 })).toBeNull()
    expect(fn({ lat: 0, lng: -181 })).toBeNull()
  })

  it("returns null for NaN", () => {
    const fn = buildLatLngFn()
    expect(fn({ lat: NaN, lng: 0 })).toBeNull()
  })

  it("uses a custom getLatLng function when provided", () => {
    const fn = buildLatLngFn((r: { coords: [number, number] }) => ({
      lat: r.coords[0],
      lng: r.coords[1],
    }))
    expect(fn({ coords: [51.5, -0.1] })).toEqual({ lat: 51.5, lng: -0.1 })
  })
})

describe("buildGeoJSON", () => {
  const llFn = buildLatLngFn()
  const idFn = (_: unknown, i: number) => String(i)

  it("converts valid rows to GeoJSON features", () => {
    const { collection, skipped } = buildGeoJSON(rows, llFn, idFn)
    expect(skipped).toBe(0)
    expect(collection.type).toBe("FeatureCollection")
    expect(collection.features).toHaveLength(3)
  })

  it("stores coordinates as [lng, lat]", () => {
    const { collection } = buildGeoJSON(rows, llFn, idFn)
    const first = collection.features[0]
    expect(first.geometry.coordinates).toEqual([-122.33, 47.61])
  })

  it("stores the row id in feature properties", () => {
    const { collection } = buildGeoJSON(rows, llFn, (_, i) => `row-${i}`)
    expect(collection.features[0].properties.id).toBe("row-0")
  })

  it("counts rows with no coordinates as skipped", () => {
    const { collection, skipped } = buildGeoJSON(rowsWithMissing, llFn, idFn)
    expect(skipped).toBe(2)
    expect(collection.features).toHaveLength(3)
  })

  it("returns an empty collection for all-missing rows", () => {
    const noCoords = [{ name: "A" }, { name: "B" }]
    const { collection, skipped } = buildGeoJSON(noCoords, llFn, idFn)
    expect(skipped).toBe(2)
    expect(collection.features).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// Component rendering tests
// ---------------------------------------------------------------------------

describe("ResultsMapSkeleton", () => {
  it("renders a skeleton element", () => {
    render(<ResultsMapSkeleton />)
    // Skeleton uses data-slot="skeleton"
    expect(document.querySelector("[data-slot='skeleton']")).toBeInTheDocument()
  })
})

describe("ResultsMap", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("renders the map container with aria-label", () => {
    render(<ResultsMap rows={rows} />)
    expect(screen.getByRole("application", { name: "Results map" })).toBeInTheDocument()
  })

  it("accepts a custom aria-label", () => {
    render(<ResultsMap rows={rows} aria-label="Coffee shop map" />)
    expect(screen.getByRole("application", { name: "Coffee shop map" })).toBeInTheDocument()
  })

  it("shows the loading skeleton when loading=true", () => {
    render(<ResultsMap rows={rows} loading />)
    expect(document.querySelector("[data-slot='skeleton']")).toBeInTheDocument()
    expect(screen.queryByRole("application")).not.toBeInTheDocument()
  })

  it("shows empty state text when all rows lack coordinates", () => {
    render(<ResultsMap rows={[{ name: "No coords" }]} />)
    expect(screen.getByText("No rows with a location")).toBeInTheDocument()
  })

  it("shows missing-location notice when some rows lack coordinates", () => {
    render(<ResultsMap rows={rowsWithMissing} />)
    expect(screen.getByText(/2 rows have no location/)).toBeInTheDocument()
  })

  it("shows singular missing-location notice for one row", () => {
    const oneRow = [
      { id: "a", lat: 47.61, lng: -122.33 },
      { id: "b", lat: null, lng: null },
    ]
    render(<ResultsMap rows={oneRow} />)
    expect(screen.getByText(/1 row has no location/)).toBeInTheDocument()
  })

  it("does not show missing-location notice when all rows have coordinates", () => {
    render(<ResultsMap rows={rows} />)
    expect(screen.queryByText(/no location/)).not.toBeInTheDocument()
  })

  it("renders zoom in and zoom out buttons", () => {
    render(<ResultsMap rows={rows} />)
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeInTheDocument()
  })

  it("renders the list view toggle button", () => {
    render(<ResultsMap rows={rows} />)
    expect(screen.getByRole("button", { name: /list view/i })).toBeInTheDocument()
  })

  it("list view toggle opens and closes the row table", async () => {
    render(<ResultsMap rows={rows} />)
    const toggle = screen.getByRole("button", { name: /list view/i })

    // Initially closed
    expect(screen.queryByRole("table")).not.toBeInTheDocument()

    // Open
    await userEvent.click(toggle)
    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(toggle).toHaveAttribute("aria-expanded", "true")

    // Close
    await userEvent.click(toggle)
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
    expect(toggle).toHaveAttribute("aria-expanded", "false")
  })

  it("list view shows only plotted rows (excludes missing-coord rows)", async () => {
    render(<ResultsMap rows={rowsWithMissing} />)
    await userEvent.click(screen.getByRole("button", { name: /list view/i }))

    // 3 plotted rows + 1 header row
    const rows2 = screen.getAllByRole("row")
    expect(rows2).toHaveLength(4) // header + 3 data rows
  })

  it("list view toggle label shows the plotted row count", () => {
    render(<ResultsMap rows={rowsWithMissing} />)
    expect(screen.getByRole("button", { name: /list view \(3 rows\)/i })).toBeInTheDocument()
  })

  it("list view does not render when no rows have coordinates", () => {
    render(<ResultsMap rows={[{ name: "No coords" }]} />)
    expect(screen.queryByRole("button", { name: /list view/i })).not.toBeInTheDocument()
  })

  it("list row calls onRowSelect when clicked", async () => {
    const onRowSelect = vi.fn()
    render(<ResultsMap rows={rows} onRowSelect={onRowSelect} />)
    await userEvent.click(screen.getByRole("button", { name: /list view/i }))

    const dataRows = screen.getAllByRole("row").slice(1) // skip header
    await userEvent.click(dataRows[0])
    expect(onRowSelect).toHaveBeenCalledWith(rows[0])
  })

  it("list row is keyboard-activatable with Enter when onRowSelect is provided", async () => {
    const onRowSelect = vi.fn()
    render(<ResultsMap rows={rows} onRowSelect={onRowSelect} />)
    await userEvent.click(screen.getByRole("button", { name: /list view/i }))

    const dataRows = screen.getAllByRole("row").slice(1)
    dataRows[0].focus()
    fireEvent.keyDown(dataRows[0], { key: "Enter" })
    expect(onRowSelect).toHaveBeenCalledWith(rows[0])
  })

  it("applies custom height", () => {
    render(<ResultsMap rows={rows} height={300} />)
    const mapDiv = screen.getByRole("application")
    expect(mapDiv).toHaveStyle({ height: "300px" })
  })

  it("passes aria-label to the map container", () => {
    render(<ResultsMap rows={rows} aria-label="My custom map" />)
    expect(screen.getByRole("application")).toHaveAttribute("aria-label", "My custom map")
  })
})
