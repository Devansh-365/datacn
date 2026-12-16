"use client"

import type { ComponentType } from "react"
import dynamic from "next/dynamic"
import { ResultsMapSkeleton } from "@/registry/datacn/ui/results-map"
import type { ResultsMapProps } from "@/registry/datacn/ui/results-map"
import shops from "@/content/fixtures/results-map.json"

type Shop = {
  id: string
  name: string
  city: string
  address: string
  lat: number | null
  lng: number | null
  rating: number
  phone: string
}

// Use the SSR-false lazy wrapper so the map only loads on the client.
// Cast to the concrete Shop generic so renderPopup receives a typed row.
const ResultsMap = dynamic(
  () => import("@/registry/datacn/ui/results-map"),
  { ssr: false, loading: () => <ResultsMapSkeleton /> },
) as unknown as ComponentType<ResultsMapProps<Shop>>

export default function ResultsMapDemo() {
  return (
    <ResultsMap
      rows={shops as Shop[]}
      latField="lat"
      lngField="lng"
      getRowId={(row) => row.id}
      renderPopup={(row) => (
        <div className="text-xs">
          <p className="font-semibold text-popover-foreground">{row.name}</p>
          <p className="text-muted-foreground">{row.address}</p>
          <p className="text-muted-foreground">{row.city}</p>
          <p className="mt-1 text-popover-foreground">
            Rating: {row.rating} &bull; {row.phone}
          </p>
        </div>
      )}
      height={440}
      cluster
      workerUrl="/maplibre-gl-worker.mjs"
    />
  )
}
