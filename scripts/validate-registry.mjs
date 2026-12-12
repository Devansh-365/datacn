#!/usr/bin/env node
/**
 * validate-registry.mjs
 * Reads registry.json and public/r/*.json and checks structural integrity.
 * Exits non-zero with a readable list of problems.
 */
import { readFileSync, existsSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"
import { readdirSync } from "fs"

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, "..")

const problems = []

function fail(msg) {
  problems.push(msg)
}

// ---------------------------------------------------------------------------
// 1. Read and parse registry.json
// ---------------------------------------------------------------------------
const registryPath = join(ROOT, "registry.json")
if (!existsSync(registryPath)) {
  fail("registry.json not found")
  exit()
}

let registry
try {
  registry = JSON.parse(readFileSync(registryPath, "utf8"))
} catch (e) {
  fail(`registry.json parse error: ${e.message}`)
  exit()
}

const items = registry.items ?? []
if (!Array.isArray(items)) {
  fail("registry.json: .items is not an array")
  exit()
}

// Build a set of known item names for cross-reference checks
const knownNames = new Set(items.map((i) => i.name).filter(Boolean))

// ---------------------------------------------------------------------------
// 2. Validate each item in registry.json
// ---------------------------------------------------------------------------
for (const item of items) {
  validateItem(item, `registry.json[${item.name ?? "?"}]`)
}

// ---------------------------------------------------------------------------
// 3. Read and validate every public/r/*.json file
// ---------------------------------------------------------------------------
const rDir = join(ROOT, "public", "r")
let rFiles = []
try {
  rFiles = readdirSync(rDir).filter((f) => f.endsWith(".json") && f !== "registry.json")
} catch {
  fail("public/r/ directory not found")
}

const rItemNames = new Set()
for (const fname of rFiles) {
  const fpath = join(rDir, fname)
  let rItem
  try {
    rItem = JSON.parse(readFileSync(fpath, "utf8"))
  } catch (e) {
    fail(`public/r/${fname}: parse error: ${e.message}`)
    continue
  }
  rItemNames.add(rItem.name)
  validateItem(rItem, `public/r/${fname}`, true /* skip file-exists check for inline content */)
}

// ---------------------------------------------------------------------------
// 4. Every item in registry.json must have a corresponding public/r/<name>.json
// ---------------------------------------------------------------------------
for (const item of items) {
  if (!item.name) continue
  const expected = join(rDir, `${item.name}.json`)
  if (!existsSync(expected)) {
    fail(`public/r/${item.name}.json does not exist (required for every registry item)`)
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
if (problems.length === 0) {
  console.log("registry validation passed")
  process.exit(0)
} else {
  console.error(`\nregistry validation failed — ${problems.length} problem(s):\n`)
  for (const p of problems) {
    console.error(`  - ${p}`)
  }
  console.error()
  process.exit(1)
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function validateItem(item, label, skipFileExists = false) {
  // Required fields
  for (const field of ["name", "type", "title", "description", "files"]) {
    if (!item[field]) {
      fail(`${label}: missing required field "${field}"`)
    }
  }

  if (!Array.isArray(item.files)) return

  // File path existence
  for (const fileEntry of item.files) {
    if (!fileEntry.path) {
      fail(`${label}: file entry missing "path"`)
      continue
    }
    // Only check path existence if the file has no inline content and we're not skipping
    if (!skipFileExists || !fileEntry.content) {
      const abs = join(ROOT, fileEntry.path)
      if (!existsSync(abs)) {
        fail(`${label}: file path "${fileEntry.path}" does not exist on disk`)
      }
    }

    // Parse imports from inline content (public/r/*.json) or from disk
    const source = fileEntry.content ?? (() => {
      try { return readFileSync(join(ROOT, fileEntry.path), "utf8") } catch { return "" }
    })()

    if (!source) continue

    const registryDeps = item.registryDependencies ?? []
    const npmDeps = item.dependencies ?? []

    checkImports(source, item.name, label, registryDeps, npmDeps)
  }
}

function checkImports(source, itemName, label, registryDeps, npmDeps) {
  // Extract import statements
  const importRe = /^import\s+.*?from\s+["']([^"']+)["']/gm
  let m
  while ((m = importRe.exec(source)) !== null) {
    const spec = m[1]

    if (spec.startsWith("@/registry/datacn/ui/")) {
      // e.g. @/registry/datacn/ui/json-viewer
      const depName = spec.replace("@/registry/datacn/ui/", "")
      const expectedUrl = `https://ui.getascraper.com/r/${depName}.json`

      if (!knownNames.has(depName)) {
        fail(`${label}: imports "@/registry/datacn/ui/${depName}" but "${depName}" is not a known registry item`)
      }
      if (!registryDeps.includes(expectedUrl)) {
        fail(`${label}: imports "@/registry/datacn/ui/${depName}" but registryDependencies is missing "${expectedUrl}"`)
      }
      continue
    }

    if (spec.startsWith("@/components/ui/")) {
      // e.g. @/components/ui/button
      const depName = spec.replace("@/components/ui/", "")
      if (!registryDeps.includes(depName)) {
        fail(`${label}: imports "@/components/ui/${depName}" but registryDependencies is missing bare name "${depName}"`)
      }
      continue
    }

    if (spec.startsWith("@/") || spec.startsWith(".")) {
      // other local imports — skip
      continue
    }

    // npm package (non-relative, non-@/)
    // Extract package name (strip sub-path, handle scoped packages)
    const pkg = spec.startsWith("@")
      ? spec.split("/").slice(0, 2).join("/")
      : spec.split("/")[0]

    const SKIP_PKGS = new Set(["react", "react-dom", "next", "server-only"])
    if (SKIP_PKGS.has(pkg)) continue

    // Check it's listed in dependencies
    const inDeps = npmDeps.some((d) => {
      const dName = d.startsWith("@") ? d.split("/").slice(0, 2).join("/") : d.split("/")[0]
      return dName === pkg
    })
    if (!inDeps) {
      fail(`${label}: npm import "${pkg}" is not listed in item.dependencies`)
    }
  }
}
