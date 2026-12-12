import { highlight } from "@/lib/highlight"
import { CopyButton } from "./copy-button"

export async function CodeBlock({ code, lang = "tsx" }: { code: string; lang?: "tsx" | "ts" | "bash" | "json" }) {
  const html = await highlight(code, lang)
  return (
    <div className="relative overflow-hidden rounded-xl border bg-card">
      <CopyButton value={code} label="Copy code" event={{ name: "copy_code" }} className="absolute right-3 top-3" />
      <div className="overflow-x-auto p-4 pr-12 text-[12.5px] leading-relaxed [&_pre]:font-mono" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  )
}
