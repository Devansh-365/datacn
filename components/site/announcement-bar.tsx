"use client"

import Link from "next/link"
import { ArrowRightIcon, XIcon } from "@phosphor-icons/react"
import { useSyncExternalStore, useState } from "react"

const KEY = "datacn:announcement:json-viewer"
const subscribe = () => () => {}

export function AnnouncementBar() {
  const stored = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) === "1",
    () => true
  )
  const [closed, setClosed] = useState(false)
  if (stored || closed) return null
  return (
    <div className="border-b bg-surface">
      <div className="container-page relative flex h-10 items-center justify-center gap-3 text-[13px]">
        <Link href="/tools/json-viewer" className="inline-flex items-center gap-1.5 text-brand-text hover:underline">
          Try the free JSON viewer. Nothing gets uploaded.
          <ArrowRightIcon className="size-3.5" />
        </Link>
        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={() => {
            localStorage.setItem(KEY, "1")
            setClosed(true)
          }}
          className="absolute right-4 text-muted-foreground hover:text-foreground"
        >
          <XIcon className="size-3.5" />
        </button>
      </div>
    </div>
  )
}
