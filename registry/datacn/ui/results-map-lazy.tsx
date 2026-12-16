"use client"

/**
 * Lazy wrapper for ResultsMap.
 *
 * Use this export when the map is not needed on initial render, or when
 * including it in a Server Component context. It defers the full maplibre-gl
 * bundle to client-side only via `next/dynamic` with `ssr: false`.
 *
 * CSP note (maplibre-gl v6):
 * maplibre-gl loads its worker via an inline blob URL derived from the bundled
 * worker script. Add `worker-src 'self' blob:` to your Content-Security-Policy
 * if you see worker-related CSP violations. No external CDN fetch is required
 * in v5+ — the worker is bundled and served as a blob URL by default.
 * To self-host the worker at a known URL, call
 * `maplibregl.setWorkerUrl("/path/to/maplibre-gl-worker.mjs")` before the
 * first Map instantiation.
 */

import * as React from "react"
import dynamic from "next/dynamic"
import { ResultsMapSkeleton } from "./results-map"
import type { ResultsMapProps } from "./results-map"

export const ResultsMapLazy = dynamic(
  () => import("./results-map"),
  {
    ssr: false,
    loading: () => <ResultsMapSkeleton />,
  },
) as React.ComponentType<ResultsMapProps>

export { ResultsMapSkeleton } from "./results-map"
export type { ResultsMapProps, ResultsMapStyles, LatLngFn } from "./results-map"
