import Link from "next/link"
import { ArrowRightIcon } from "@phosphor-icons/react/ssr"
export default function NotFound() {
  return (
    <div className="container-content flex flex-col items-center justify-center py-32 text-center">
      <p className="font-mono text-xs text-muted-foreground">404</p>
      <h1 className="mt-3 text-[42px] leading-tight">Page not found</h1>
      <p className="mt-3 max-w-sm text-[17px] text-muted-foreground">
        This URL does not exist. The component or tool you are looking for may have moved.
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/components"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Browse components <ArrowRightIcon className="size-3.5" />
        </Link>
        <Link
          href="/tools"
          className="inline-flex items-center gap-2 rounded-full border bg-card px-5 py-2.5 text-sm text-foreground transition-colors hover:border-foreground/20"
        >
          Free tools <ArrowRightIcon className="size-3.5" />
        </Link>
      </div>
    </div>
  )
}
