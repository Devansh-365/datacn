// Copies MapLibre's worker script into public/ so the results-map demo can load it.
import { copyFileSync, mkdirSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"

const require = createRequire(import.meta.url)
const pkgDir = dirname(require.resolve("maplibre-gl/package.json"))
mkdirSync("public", { recursive: true })
copyFileSync(join(pkgDir, "dist", "maplibre-gl-worker.mjs"), join("public", "maplibre-gl-worker.mjs"))
