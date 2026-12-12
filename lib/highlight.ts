import "server-only"
import { codeToHtml } from "shiki"

export async function highlight(code: string, lang: "tsx" | "ts" | "bash" | "json" = "tsx") {
  return codeToHtml(code, {
    lang,
    themes: { light: "github-light", dark: "github-dark-default" },
    defaultColor: "light",
  })
}
