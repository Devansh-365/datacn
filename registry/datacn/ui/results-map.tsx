"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import type {
  Map as MaplibreMap,
  Popup as MaplibrePopup,
  GeoJSONSource as MaplibreGeoJSONSource,
  LngLatBoundsLike,
} from "maplibre-gl"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import {
  PlusIcon,
  MinusIcon,
  ListBulletsIcon,
  XIcon,
  MapPinIcon,
  CaretDownIcon,
  CaretUpIcon,
} from "@phosphor-icons/react"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ResultsMapStyles {
  /** URL for the light-mode tile style. Defaults to CARTO Positron. */
  light: string
  /** URL for the dark-mode tile style. Defaults to CARTO Dark Matter. */
  dark: string
}

export type LatLngFn<R> = (row: R) => { lat: number; lng: number } | null | undefined

export interface ResultsMapProps<
  R extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Array of data rows to plot. */
  rows: R[]
  /**
   * Returns `{ lat, lng }` for a row. When omitted, falls back to `latField`
   * and `lngField`. Rows that return null are skipped and counted.
   */
  getLatLng?: LatLngFn<R>
  /** Key to read latitude from. Default `"lat"`. */
  latField?: string
  /** Key to read longitude from. Default `"lng"`. */
  lngField?: string
  /** Returns a stable string or number id for a row. Default: row index. */
  getRowId?: (row: R, index: number) => string | number
  /** Renders popup body for a clicked point. Default: compact field list. */
  renderPopup?: (row: R) => React.ReactNode
  /** Called when a point popup's "Open row" button is clicked. */
  onRowSelect?: (row: R) => void
  /** Enable MapLibre native clustering. Default `true`. */
  cluster?: boolean
  /** Override the initial map view. When omitted the map fits all points. */
  initialView?: { lat: number; lng: number; zoom: number }
  /** Height of the map container. Default `480`. */
  height?: number | string
  /** Renders the skeleton instead of the map. */
  loading?: boolean
  /**
   * Override tile style URLs. Defaults to CARTO Positron (light) and
   * Dark Matter (dark). Both require no API key up to 1M tile requests
   * per month commercial (see CARTO attribution terms). Pass your own
   * MapTiler, Stadia, or Protomaps URLs to remove that limit.
   */
  styles?: ResultsMapStyles
  /**
   * URL of MapLibre's worker script. Bundlers such as Turbopack and webpack
   * do not copy `maplibre-gl/dist/maplibre-gl-worker.mjs` next to the bundle,
   * so MapLibre cannot find it on its own. Copy that file into `public/` and
   * pass its path here, for example `"/maplibre-gl-worker.mjs"`.
   */
  workerUrl?: string
  /** Accessible label for the map region. Default `"Results map"`. */
  "aria-label"?: string
  className?: string
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DEFAULT_STYLES: ResultsMapStyles = {
  light: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
  dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
}

// Colors that work on both CARTO styles
const CLUSTER_PAINT_LIGHT = {
  small: "#2563eb",
  medium: "#1d4ed8",
  large: "#1e3a8a",
}
const CLUSTER_PAINT_DARK = {
  small: "#60a5fa",
  medium: "#3b82f6",
  large: "#2563eb",
}
const POINT_COLOR_LIGHT = "#2563eb"
const POINT_COLOR_DARK = "#60a5fa"

// ---------------------------------------------------------------------------
// Local GeoJSON types (avoids requiring @types/geojson separately)
// ---------------------------------------------------------------------------

interface MapPoint {
  type: "Feature"
  geometry: { type: "Point"; coordinates: [number, number] }
  properties: { id: string }
}

interface MapCollection {
  type: "FeatureCollection"
  features: MapPoint[]
}

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

export function buildLatLngFn<R extends Record<string, unknown>>(
  getLatLng?: LatLngFn<R>,
  latField = "lat",
  lngField = "lng",
): LatLngFn<R> {
  if (getLatLng) return getLatLng
  return (row: R) => {
    const rawLat = row[latField]
    const rawLng = row[lngField]
    // Treat explicit null/undefined as missing (Number(null) === 0 which would
    // otherwise appear as valid coordinates at 0°N 0°E — Null Island)
    if (rawLat == null || rawLng == null) return null
    const lat = Number(rawLat)
    const lng = Number(rawLng)
    if (!isFinite(lat) || !isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180)
      return null
    return { lat, lng }
  }
}

export function buildGeoJSON<R extends Record<string, unknown>>(
  rows: R[],
  llFn: LatLngFn<R>,
  idFn: (row: R, i: number) => string,
): { collection: MapCollection; skipped: number } {
  const features: MapPoint[] = []
  let skipped = 0
  for (let i = 0; i < rows.length; i++) {
    const ll = llFn(rows[i])
    if (!ll) {
      skipped++
      continue
    }
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [ll.lng, ll.lat] },
      properties: { id: idFn(rows[i], i) },
    })
  }
  return { collection: { type: "FeatureCollection", features }, skipped }
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

export function ResultsMapSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Skeleton className="h-[480px] w-full rounded-lg" />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Internal popup components
// ---------------------------------------------------------------------------

function DefaultPopupContent({ row }: { row: Record<string, unknown> }) {
  const entries = Object.entries(row).filter(([, v]) => v !== null && v !== undefined)
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
      {entries.slice(0, 8).map(([k, v]) => (
        <React.Fragment key={k}>
          <dt className="font-medium text-muted-foreground capitalize">
            {k.replace(/[_-]/g, " ")}
          </dt>
          <dd className="truncate text-foreground">{String(v)}</dd>
        </React.Fragment>
      ))}
      {entries.length > 8 && (
        <dd className="col-span-2 text-muted-foreground text-xs">
          +{entries.length - 8} more fields
        </dd>
      )}
    </dl>
  )
}

function PopupContent({
  row,
  renderPopup,
  onClose,
  onRowSelect,
}: {
  row: Record<string, unknown>
  renderPopup?: (row: Record<string, unknown>) => React.ReactNode
  onClose: () => void
  onRowSelect?: (row: Record<string, unknown>) => void
}) {
  return (
    <div className="min-w-[200px] rounded-lg bg-popover p-3 text-popover-foreground shadow-md ring-1 ring-border/50">
      <div className="mb-2 flex items-start justify-between gap-2">
        <span className="text-xs font-semibold">Details</span>
        <button
          type="button"
          onClick={onClose}
          className="rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Close popup"
        >
          <XIcon className="size-3.5" aria-hidden />
        </button>
      </div>
      {renderPopup ? renderPopup(row) : <DefaultPopupContent row={row} />}
      {onRowSelect && (
        <button
          type="button"
          onClick={() => onRowSelect(row)}
          className="mt-2 w-full rounded-md bg-primary px-2 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Open row
        </button>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function ResultsMap<R extends Record<string, unknown> = Record<string, unknown>>({
  rows,
  getLatLng,
  latField = "lat",
  lngField = "lng",
  getRowId,
  renderPopup,
  onRowSelect,
  cluster = true,
  initialView,
  height = 480,
  loading = false,
  styles,
  workerUrl,
  "aria-label": ariaLabel = "Results map",
  className,
}: ResultsMapProps<R>) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const mapRef = React.useRef<MaplibreMap | null>(null)
  const maplibrePopupRef = React.useRef<MaplibrePopup | null>(null)
  const popupStyleRef = React.useRef<HTMLStyleElement | null>(null)

  // Portal state for React-rendered popup
  const [popupContainer, setPopupContainer] = React.useState<HTMLDivElement | null>(null)
  const [selectedRow, setSelectedRow] = React.useState<R | null>(null)
  const [listOpen, setListOpen] = React.useState(false)
  const [isDark, setIsDark] = React.useState(false)
  const [mapReady, setMapReady] = React.useState(false)

  // Stable refs so effects only run once but always read current values
  const clusterRef = React.useRef(cluster)
  const stylesRef = React.useRef(styles)
  const isDarkRef = React.useRef(isDark)
  const initialViewRef = React.useRef(initialView)
  const workerUrlRef = React.useRef(workerUrl)
  const renderPopupRef = React.useRef(renderPopup)
  const onRowSelectRef = React.useRef(onRowSelect)
  const setSelectedRowRef = React.useRef(setSelectedRow)
  const setPopupContainerRef = React.useRef(setPopupContainer)
  // Tracks the style URL currently loaded so setStyle is not called redundantly
  const currentStyleUrlRef = React.useRef("")

  const llFn = React.useMemo(
    // getLatLng identity only matters if the user passes a new fn reference
    () => buildLatLngFn<R>(getLatLng, latField, lngField),
    [getLatLng, latField, lngField],
  )

  const idFn = React.useCallback(
    (row: R, i: number): string => String(getRowId ? getRowId(row, i) : i),
    [getRowId],
  )

  const { collection, skipped } = React.useMemo(
    () => buildGeoJSON(rows, llFn, idFn),
    [rows, llFn, idFn],
  )

  const rowsById = React.useMemo(() => {
    const m = new Map<string, R>()
    rows.forEach((row, i) => m.set(idFn(row, i), row))
    return m
  }, [rows, idFn])

  // Keep refs in sync for use inside the one-time effect
  const collectionRef = React.useRef(collection)
  const rowsByIdRef = React.useRef(rowsById)

  // Detect dark mode: watch the <html> class (compatible with next-themes)
  React.useEffect(() => {
    const update = () => {
      setIsDark(document.documentElement.classList.contains("dark"))
    }
    update()
    const obs = new MutationObserver(update)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => obs.disconnect()
  }, [])

  const resolveStyleUrl = React.useCallback(
    (dark: boolean) =>
      dark
        ? (stylesRef.current?.dark ?? DEFAULT_STYLES.dark)
        : (stylesRef.current?.light ?? DEFAULT_STYLES.light),
    [],
  )

  const handleClosePopup = React.useCallback(() => {
    if (maplibrePopupRef.current) {
      maplibrePopupRef.current.remove()
      maplibrePopupRef.current = null
    }
    setPopupContainer(null)
    setSelectedRow(null)
  }, [])

  const handleClosePopupRef = React.useRef(handleClosePopup)

  // Update "latest value" refs synchronously after every render, before paint.
  // This satisfies react-hooks/refs which prohibits direct .current writes in render.
  React.useLayoutEffect(() => {
    clusterRef.current = cluster
    stylesRef.current = styles
    isDarkRef.current = isDark
    workerUrlRef.current = workerUrl
    renderPopupRef.current = renderPopup
    onRowSelectRef.current = onRowSelect
    collectionRef.current = collection
    rowsByIdRef.current = rowsById
    handleClosePopupRef.current = handleClosePopup
  })

  // -------------------------------------------------------------------------
  // Build and add map layers (called on initial style.load and after setStyle)
  // -------------------------------------------------------------------------

  const addLayers = React.useCallback((map: MaplibreMap) => {
    const cl = clusterRef.current
    const dark = isDarkRef.current
    const cp = dark ? CLUSTER_PAINT_DARK : CLUSTER_PAINT_LIGHT
    const pc = dark ? POINT_COLOR_DARK : POINT_COLOR_LIGHT
    const data = collectionRef.current

    map.addSource("results-map-rows", {
      type: "geojson",
      data: data as unknown as MapCollection,
      cluster: cl,
      clusterMaxZoom: 14,
      clusterRadius: 50,
    })

    if (cl) {
      map.addLayer({
        id: "results-map-clusters",
        type: "circle",
        source: "results-map-rows",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": [
            "step",
            ["get", "point_count"],
            cp.small,
            10,
            cp.medium,
            50,
            cp.large,
          ],
          "circle-radius": ["step", ["get", "point_count"], 20, 10, 30, 50, 40],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.9,
        },
      })

      map.addLayer({
        id: "results-map-cluster-count",
        type: "symbol",
        source: "results-map-rows",
        filter: ["has", "point_count"],
        layout: {
          "text-field": "{point_count_abbreviated}",
          "text-size": 12,
        },
        paint: { "text-color": "#ffffff" },
      })
    }

    map.addLayer({
      id: "results-map-points",
      type: "circle",
      source: "results-map-rows",
      filter: cl ? ["!", ["has", "point_count"]] : ["all"],
      paint: {
        "circle-color": pc,
        "circle-radius": 7,
        "circle-stroke-width": 2,
        "circle-stroke-color": "#ffffff",
      },
    })
  }, []) // Uses only stable refs

  // -------------------------------------------------------------------------
  // Initialize MapLibre (runs once on mount)
  // -------------------------------------------------------------------------

  React.useEffect(() => {
    if (!containerRef.current) return
    let cancelled = false

    // Inject popup style reset (scoped to our popup class)
    const styleEl = document.createElement("style")
    styleEl.textContent = `.results-map-popup .maplibregl-popup-content { padding: 0; background: transparent; box-shadow: none; border: none; } .results-map-popup .maplibregl-popup-tip { display: none; }`
    document.head.appendChild(styleEl)
    popupStyleRef.current = styleEl

    async function init() {
      const ml = await import("maplibre-gl")
      if (workerUrlRef.current) ml.setWorkerUrl(new URL(workerUrlRef.current, window.location.href).href)
      await import("maplibre-gl/dist/maplibre-gl.css")

      if (cancelled || !containerRef.current) return

      const dark = isDarkRef.current
      const iv = initialViewRef.current
      const styleUrl = resolveStyleUrl(dark)
      currentStyleUrlRef.current = styleUrl

      const map = new ml.Map({
        container: containerRef.current,
        style: styleUrl,
        attributionControl: false,
        // Navigation control replaced by our Phosphor-icon zoom buttons
      })

      // Compact attribution control in the bottom-right
      map.addControl(new ml.AttributionControl({ compact: true }), "bottom-right")

      mapRef.current = map

      // Re-add sources and layers after every style load (initial + setStyle)
      map.on("style.load", () => {
        if (cancelled) return
        addLayers(map)
      })

      // Run once after initial full load
      map.on("load", () => {
        if (cancelled) return
        setMapReady(true)

        // Fit bounds if no initialView was supplied
        if (!iv) {
          const feats = collectionRef.current.features
          if (feats.length === 1) {
            map.setCenter(feats[0].geometry.coordinates as [number, number])
            map.setZoom(12)
          } else if (feats.length > 1) {
            const bounds = new ml.LngLatBounds()
            feats.forEach((f) => bounds.extend(f.geometry.coordinates as [number, number]))
            map.fitBounds(bounds as LngLatBoundsLike, { padding: 60, maxZoom: 14 })
          }
        } else {
          map.setCenter([iv.lng, iv.lat])
          map.setZoom(iv.zoom)
        }

        // Cluster click: zoom into cluster
        if (clusterRef.current) {
          map.on("click", "results-map-clusters", async (e) => {
            if (!e.features?.length) return
            const feat = e.features[0]
            const clusterId = feat.properties?.cluster_id
            if (clusterId == null) return
            const source = map.getSource(
              "results-map-rows",
            ) as unknown as MaplibreGeoJSONSource
            try {
              const zoom = await source.getClusterExpansionZoom(Number(clusterId))
              const coords = (feat.geometry as MapPoint["geometry"]).coordinates as [number, number]
              map.easeTo({ center: coords, zoom })
            } catch {
              // cluster may have dissolved; ignore
            }
          })
        }

        // Point click: open React popup
        map.on("click", "results-map-points", (e) => {
          if (!e.features?.length) return
          const feat = e.features[0]
          const rowId = String(feat.properties?.id ?? "")
          const row = rowsByIdRef.current.get(rowId)
          if (!row) return

          const coords = (feat.geometry as MapPoint["geometry"]).coordinates as [number, number]

          // Remove any existing popup
          if (maplibrePopupRef.current) {
            maplibrePopupRef.current.remove()
            maplibrePopupRef.current = null
          }

          // Create a bare div that MapLibre owns; we portal React into it
          const container = document.createElement("div")
          const popup = new ml.Popup({
            closeButton: false,
            maxWidth: "300px",
            className: "results-map-popup",
            offset: 12,
          })
            .setLngLat(coords)
            .setDOMContent(container)
            .addTo(map)

          popup.on("close", () => {
            setSelectedRowRef.current(null)
            setPopupContainerRef.current(null)
            maplibrePopupRef.current = null
          })

          maplibrePopupRef.current = popup
          setPopupContainerRef.current(container)
          setSelectedRowRef.current(row as unknown as R)
        })

        // Click on background: close popup
        map.on("click", (e) => {
          const layers = clusterRef.current
            ? ["results-map-clusters", "results-map-points"]
            : ["results-map-points"]
          const hit = map.queryRenderedFeatures(e.point, { layers })
          if (!hit.length) handleClosePopupRef.current()
        })

        // Pointer cursor on interactive layers
        const setCursorPointer = () => {
          map.getCanvas().style.cursor = "pointer"
        }
        const setCursorDefault = () => {
          map.getCanvas().style.cursor = ""
        }
        if (clusterRef.current) {
          map.on("mouseenter", "results-map-clusters", setCursorPointer)
          map.on("mouseleave", "results-map-clusters", setCursorDefault)
        }
        map.on("mouseenter", "results-map-points", setCursorPointer)
        map.on("mouseleave", "results-map-points", setCursorDefault)
      })
    }

    init().catch(console.error)

    return () => {
      cancelled = true
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
      if (popupStyleRef.current) {
        popupStyleRef.current.remove()
        popupStyleRef.current = null
      }
      setMapReady(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Intentionally runs once

  // -------------------------------------------------------------------------
  // Update GeoJSON data when rows change
  // -------------------------------------------------------------------------

  React.useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    const source = map.getSource("results-map-rows") as MaplibreGeoJSONSource | undefined
    if (source) {
      void source.setData(collection as unknown as MapCollection)
    }
  }, [collection, mapReady])

  // -------------------------------------------------------------------------
  // Switch tile style when theme changes
  // -------------------------------------------------------------------------

  React.useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    const url = resolveStyleUrl(isDark)
    // Compare against tracked style URL to avoid redundant reloads
    if (currentStyleUrlRef.current !== url) {
      currentStyleUrlRef.current = url
      map.setStyle(url)
    }
  }, [isDark, mapReady, resolveStyleUrl])

  // -------------------------------------------------------------------------
  // List view data
  // -------------------------------------------------------------------------

  const plottedRows = React.useMemo(
    () => rows.filter((row) => !!llFn(row)),
    [rows, llFn],
  )

  const listColumns = React.useMemo(
    () => (plottedRows.length > 0 ? Object.keys(plottedRows[0]).slice(0, 5) : []),
    [plottedRows],
  )

  const listId = React.useId()

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {skipped > 0 && (
        <p className="text-xs text-muted-foreground" role="status">
          {skipped} {skipped === 1 ? "row has" : "rows have"} no location and{" "}
          {skipped === 1 ? "is" : "are"} not shown on the map.
        </p>
      )}

      {loading ? (
        <ResultsMapSkeleton />
      ) : (
        <div
          ref={containerRef}
          role="application"
          aria-label={ariaLabel}
          className="relative overflow-hidden rounded-lg border border-border"
          style={{ height }}
        >
          {/* Custom zoom controls using Phosphor icons */}
          <div className="absolute right-3 top-3 z-10 flex flex-col gap-1">
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-8 bg-background/90 shadow-sm backdrop-blur-sm"
              onClick={() => mapRef.current?.zoomIn()}
              aria-label="Zoom in"
            >
              <PlusIcon className="size-4" aria-hidden />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-8 bg-background/90 shadow-sm backdrop-blur-sm"
              onClick={() => mapRef.current?.zoomOut()}
              aria-label="Zoom out"
            >
              <MinusIcon className="size-4" aria-hidden />
            </Button>
          </div>

          {/* Empty state */}
          {collection.features.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted/40">
              <MapPinIcon className="size-8 text-muted-foreground" weight="light" aria-hidden />
              <p className="text-sm text-muted-foreground">No rows with a location</p>
            </div>
          )}

          {/* React portal into MapLibre popup container */}
          {selectedRow !== null &&
            popupContainer !== null &&
            createPortal(
              <PopupContent
                row={selectedRow as unknown as Record<string, unknown>}
                renderPopup={
                  renderPopup
                    ? (r) => renderPopup(r as unknown as R)
                    : undefined
                }
                onClose={handleClosePopup}
                onRowSelect={
                  onRowSelect
                    ? (r) => onRowSelect(r as unknown as R)
                    : undefined
                }
              />,
              popupContainer,
            )}
        </div>
      )}

      {/* Keyboard-accessible list view */}
      {plottedRows.length > 0 && (
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setListOpen((o) => !o)}
            aria-expanded={listOpen}
            aria-controls={listId}
          >
            <ListBulletsIcon className="size-3.5" aria-hidden />
            List view ({plottedRows.length} rows)
            {listOpen ? (
              <CaretUpIcon className="size-3" aria-hidden />
            ) : (
              <CaretDownIcon className="size-3" aria-hidden />
            )}
          </Button>

          {listOpen && (
            <div
              id={listId}
              className="mt-1.5 max-h-60 overflow-auto rounded-md border border-border"
              role="region"
              aria-label="Plotted rows list"
            >
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th
                      scope="col"
                      className="px-3 py-2 text-left font-medium text-muted-foreground"
                    >
                      #
                    </th>
                    {listColumns.map((k) => (
                      <th
                        key={k}
                        scope="col"
                        className="px-3 py-2 text-left font-medium capitalize text-muted-foreground"
                      >
                        {k.replace(/[_-]/g, " ")}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {plottedRows.map((row, i) => (
                    <tr
                      key={idFn(row, i)}
                      className={cn(
                        "border-b border-border last:border-0",
                        onRowSelect &&
                          "cursor-pointer hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                      )}
                      onClick={() => onRowSelect?.(row)}
                      tabIndex={onRowSelect ? 0 : undefined}
                      onKeyDown={(e) => {
                        if (onRowSelect && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault()
                          onRowSelect(row)
                        }
                      }}
                      aria-label={`Row ${i + 1}`}
                    >
                      <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                      {listColumns.map((k) => (
                        <td key={k} className="max-w-[140px] truncate px-3 py-2">
                          {String((row as Record<string, unknown>)[k] ?? "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default ResultsMap
