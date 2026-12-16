import type { ComponentMeta } from "../types"

export const meta: ComponentMeta = {
  slug: "results-map",
  name: "Results Map",
  description:
    "Plot scraped rows on an interactive map with clustering, dark-mode tile switching, and an accessible list-view fallback.",
  category: "viewers",
  status: "live",
  wave: 3,
  files: [
    "registry/datacn/ui/results-map.tsx",
    "registry/datacn/ui/results-map-lazy.tsx",
  ],
  dependencies: ["maplibre-gl", "@phosphor-icons/react"],
  registryDependencies: ["button", "skeleton"],
  usage: `import { ResultsMapLazy } from "@/components/ui/results-map-lazy"
import rows from "@/content/fixtures/results-map.json"

export function CoffeeShopMap() {
  return (
    <ResultsMapLazy
      rows={rows}
      latField="lat"
      lngField="lng"
      getRowId={(row) => row.id as string}
      height={480}
      cluster
    />
  )
}`,
  props: [
    {
      name: "rows",
      type: "R[]",
      required: true,
      description: "Array of data rows to plot.",
    },
    {
      name: "getLatLng",
      type: "(row: R) => { lat: number; lng: number } | null | undefined",
      description:
        "Returns lat/lng for a row. When omitted, falls back to latField and lngField.",
    },
    {
      name: "latField",
      type: "string",
      default: '"lat"',
      description: "Key to read latitude from when getLatLng is not provided.",
    },
    {
      name: "lngField",
      type: "string",
      default: '"lng"',
      description: "Key to read longitude from when getLatLng is not provided.",
    },
    {
      name: "getRowId",
      type: "(row: R, index: number) => string | number",
      description: "Returns a stable id for a row. Default: row index.",
    },
    {
      name: "renderPopup",
      type: "(row: R) => React.ReactNode",
      description: "Renders the popup body for a clicked point. Default: compact field list.",
    },
    {
      name: "onRowSelect",
      type: "(row: R) => void",
      description: "Called when the popup's Open row button is clicked.",
    },
    {
      name: "cluster",
      type: "boolean",
      default: "true",
      description: "Enable MapLibre native GeoJSON clustering.",
    },
    {
      name: "initialView",
      type: "{ lat: number; lng: number; zoom: number }",
      description:
        "Override the initial map view. When omitted the map fits all plotted points.",
    },
    {
      name: "height",
      type: "number | string",
      default: "480",
      description: "Height of the map container.",
    },
    {
      name: "loading",
      type: "boolean",
      default: "false",
      description: "Renders the ResultsMapSkeleton instead of the map.",
    },
    {
      name: "styles",
      type: "{ light: string; dark: string }",
      description:
        "Override tile style URLs. Defaults to CARTO Positron (light) and Dark Matter (dark). No API key required up to 1M tile requests per month commercial.",
    },
    {
      name: "aria-label",
      type: "string",
      default: '"Results map"',
      description: "Accessible label for the map region.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the zoom controls and list-view toggle" },
    { keys: "Enter / Space", action: "Activate the focused zoom button or toggle" },
    {
      keys: "Enter / Space (list row)",
      action: "Trigger onRowSelect for a row in list view",
    },
  ],
  accessibility: [
    "The map container uses role='application' with an aria-label.",
    "Zoom controls are native buttons with aria-label (Zoom in / Zoom out) and Phosphor icons.",
    "A collapsible list-view toggle renders all plotted rows in a keyboard-navigable table.",
    "Missing-location notice uses role='status' so screen readers announce the count.",
    "The popup close button has an aria-label.",
  ],
  whenToUse: [
    "Scraped results that include lat/lng, such as business listings, job postings, or property data.",
    "Any dataset where geographic distribution matters alongside a data table.",
    "Dashboards that need a map overview with drill-down row details.",
  ],
  whenNotToUse: [
    "Datasets with no geographic data. Use Dataset Table instead.",
    "Applications with a strict CSP that cannot allow blob: worker sources without updating headers.",
    "Situations where maplibre-gl's ~307 KB gzipped bundle cost is unacceptable. Use a static image map or Leaflet instead.",
  ],
  related: ["dataset-table", "json-viewer"],
}
