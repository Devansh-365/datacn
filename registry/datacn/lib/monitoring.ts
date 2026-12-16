/**
 * Monitoring utilities
 *
 * Pure functions for fill-rate analysis, change detection, and baseline
 * comparison across scraper runs. Zero npm dependencies, no React imports.
 *
 * Install: npx shadcn@latest add @datacn/monitoring
 */

// ─── Empty-value predicate ────────────────────────────────────────────────────

/**
 * Returns true when a value should be treated as "empty" for fill-rate
 * purposes. Empty: null, undefined, "" (empty string), whitespace-only
 * strings, and empty arrays. NOT empty: 0, false, NaN, non-empty strings,
 * non-empty arrays, objects.
 */
function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === "string") return value.trim() === ""
  if (Array.isArray(value)) return value.length === 0
  return false
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface FieldHealthDelta {
  field: string
  currentRate: number
  baselineRate: number
  delta: number
}

export interface FieldChange<T> {
  key: string
  previous: T
  current: T
  changedFields: { field: string; oldValue: unknown; newValue: unknown }[]
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Median of a numeric array. Returns 0 for an empty array.
 * Does not mutate the input.
 */
export function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid]
}

/**
 * Fill rate: fraction of non-empty values for a single field across all items.
 * Returns a number in [0, 1]. Returns 0 when items is empty.
 */
export function fillRate(items: Record<string, unknown>[], field: string): number {
  if (items.length === 0) return 0
  const filled = items.filter((item) => !isEmpty(item[field])).length
  return filled / items.length
}

/**
 * Per-field fill rates for all fields discovered in the item set.
 * Returns an empty object when items is empty.
 */
export function fieldFillRates(
  items: Record<string, unknown>[],
): Record<string, number> {
  if (items.length === 0) return {}
  const keySet = new Set<string>()
  for (const item of items) for (const k of Object.keys(item)) keySet.add(k)
  const result: Record<string, number> = {}
  for (const field of keySet) {
    result[field] = fillRate(items, field)
  }
  return result
}

/**
 * Compare two fill-rate snapshots and return fields whose rate dropped by more
 * than `threshold` (default 0.05, i.e. a 5 percentage-point drop).
 * Returns all changed fields; the caller decides how to classify severity.
 */
export function fillRateChanges(
  current: Record<string, number>,
  baseline: Record<string, number>,
  threshold = 0.05,
): FieldHealthDelta[] {
  const result: FieldHealthDelta[] = []
  for (const field of Object.keys(current)) {
    const currentRate = current[field]
    const baselineRate = baseline[field] ?? 0
    const delta = currentRate - baselineRate
    if (delta < -threshold) {
      result.push({ field, currentRate, baselineRate, delta })
    }
  }
  return result
}

/**
 * Compare an item count against a baseline.
 * Returns the current count, baseline, absolute delta, and percentage delta.
 * deltaPercent is 0 when baseline is 0 to avoid division by zero.
 */
export function countDelta(
  current: number,
  baseline: number,
): {
  current: number
  baseline: number
  delta: number
  deltaPercent: number
} {
  const delta = current - baseline
  const deltaPercent = baseline === 0 ? 0 : delta / baseline
  return { current, baseline, delta, deltaPercent }
}

/**
 * Detect additions, removals, and field-level changes between two item arrays.
 *
 * @param previous - The previous snapshot.
 * @param current - The current snapshot.
 * @param keyField - Either a field name (string) or a key function that maps
 *   an item to its string identity. Duplicate keys are silently deduplicated
 *   (last value wins) within each array.
 */
export function detectChanges<T extends Record<string, unknown>>(
  previous: T[],
  current: T[],
  keyField: string | ((item: T) => string),
): { added: T[]; removed: T[]; changed: FieldChange<T>[] } {
  const getKey: (item: T) => string =
    typeof keyField === "function"
      ? keyField
      : (item) => String(item[keyField] ?? "")

  const prevMap = new Map<string, T>()
  for (const item of previous) prevMap.set(getKey(item), item)

  const currMap = new Map<string, T>()
  for (const item of current) currMap.set(getKey(item), item)

  const added: T[] = []
  const removed: T[] = []
  const changed: FieldChange<T>[] = []

  for (const [key, currItem] of currMap) {
    if (!prevMap.has(key)) {
      added.push(currItem)
    } else {
      const prevItem = prevMap.get(key)!
      const changedFields = compareFields(prevItem, currItem)
      if (changedFields.length > 0) {
        changed.push({ key, previous: prevItem, current: currItem, changedFields })
      }
    }
  }

  for (const [key, prevItem] of prevMap) {
    if (!currMap.has(key)) {
      removed.push(prevItem)
    }
  }

  return { added, removed, changed }
}

/**
 * Compare two item records field-by-field and return the fields that differ.
 * Only considers keys present in either object.
 * Uses strict equality (===) for comparison.
 */
export function compareFields(
  oldItem: Record<string, unknown>,
  newItem: Record<string, unknown>,
): { field: string; oldValue: unknown; newValue: unknown }[] {
  const keySet = new Set([...Object.keys(oldItem), ...Object.keys(newItem)])
  const result: { field: string; oldValue: unknown; newValue: unknown }[] = []
  for (const field of keySet) {
    const oldValue = oldItem[field]
    const newValue = newItem[field]
    if (oldValue !== newValue) {
      result.push({ field, oldValue, newValue })
    }
  }
  return result
}
