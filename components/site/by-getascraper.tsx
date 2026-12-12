import Image from "next/image"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/** "by GetAScraper" credit with the GetAScraper mark, linking to getascraper.com. */
export function ByGetAScraper({ className }: { className?: string }) {
  return (
    <a
      href={site.getascraper}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
    >
      <span>by</span>
      <Image src="/getascraper-mark.png" alt="" width={16} height={16} className="size-4 rounded-[4px]" />
      <span className="font-medium">GetAScraper</span>
    </a>
  )
}
