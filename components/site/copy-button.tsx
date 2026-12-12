"use client"

import { CheckIcon, CopyIcon } from "@phosphor-icons/react"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { track } from "@/lib/track"

export function CopyButton({
  value,
  label = "Copy",
  event,
  className,
  children,
}: {
  value: string
  label?: string
  event?: { name: "copy_install_command" | "copy_prompt" | "copy_code"; slug?: string }
  className?: string
  children?: React.ReactNode
}) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      aria-label={copied ? "Copied" : label}
      onClick={async () => {
        await navigator.clipboard.writeText(value)
        if (event) track(event.name, { slug: event.slug })
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
      className={cn(
        "inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground",
        className
      )}
    >
      {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
      {children}
    </button>
  )
}
