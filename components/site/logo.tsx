import Link from "next/link"
import { cn } from "@/lib/utils"

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-5", className)} fill="none">
      <rect x="2" y="2" width="20" height="20" rx="6" className="fill-brand" />
      <path d="M8 8.5h2.5M8 12h5M8 15.5h8" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2 font-display text-[17px] font-medium tracking-tight", className)}>
      <LogoMark />
      datacn
    </Link>
  )
}
