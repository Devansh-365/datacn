"use client"

import { UploadSimpleIcon } from "@phosphor-icons/react"
import { useRef, useState } from "react"
import { cn } from "@/lib/utils"

/** Wraps an input area with drag and drop plus a file picker button. Reads files as text, client side only. */
export function FileDrop({
  accept,
  onText,
  children,
  className,
}: {
  accept: string
  onText: (text: string, name: string) => void
  children: React.ReactNode
  className?: string
}) {
  const [over, setOver] = useState(false)
  const read = async (file: File | undefined) => {
    if (!file) return
    onText(await file.text(), file.name)
  }
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        void read(e.dataTransfer.files[0])
      }}
      className={cn("relative", over && "ring-2 ring-brand ring-offset-2 ring-offset-background rounded-xl", className)}
    >
      {children}
      {over && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-xl bg-background/80 text-sm text-brand-text">
          Drop the file to open it
        </div>
      )}
    </div>
  )
}

export function UploadButton({ accept, onText }: { accept: string; onText: (text: string, name: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="sr-only"
        aria-label="Upload a file"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          if (f) onText(await f.text(), f.name)
          e.target.value = ""
        }}
      />
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-surface px-3 text-[13px] text-muted-foreground hover:text-foreground"
      >
        <UploadSimpleIcon className="size-3.5" /> Upload
      </button>
    </>
  )
}

export function ToolButton({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-surface px-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
    >
      {children}
    </button>
  )
}

export function download(text: string, filename: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
