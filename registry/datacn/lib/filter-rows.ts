/**
 * Filter-rows utilities
 *
 * Pure functions for applying column-level filter rules to a row array.
 * Zero npm dependencies, no React imports.
 *
 * Ships as a second file in the dataset-table registry item.
 * Install via: npx shadcn@latest add @datacn/dataset-table
 */

// ─── Types ───────────────────────────────────────────────────────────────────

export type FilterOperator =
  | "contains"
  | "equals"
  | "gt"
  | "lt"
  | "isEmpty"
  | "isNotEmpty"

export interface FilterRule {
  id: string
  column: string
  operator: FilterOperator
  /** Raw input string; interpreted per operator. Unused for isEmpty and isNotEmpty. */
  value?: string
}

// ─── Arity table ─────────────────────────────────────────────────────────────

/**
 * Operators that need a value vs. those that need none.
 */
export const OPERATOR_ARITY: Record<FilterOperator, "none" | "one"> = {
  contains: "one",
  equals: "one",
  gt: "one",
  lt: "one",
  isEmpty: "none",
  isNotEmpty: "none",
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}/

function cellText(value: unknown): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

/**
 * Returns true when a value is "empty" for filtering purposes.
 * Empty: null, undefined, whitespace-only string, and empty array.
 * NOT empty: 0, false, NaN, non-empty strings, non-empty arrays, objects with keys.
 *
 * Matches the semantics in monitoring.ts.
 */
function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === "string") return value.trim() === ""
  if (Array.isArray(value)) return value.length === 0
  return false
}

function asFiniteNumber(s: string): number | null {
  const n = Number(s)
  return isFinite(n) ? n : null
}

function asDateMs(s: string): number | null {
  if (!ISO_DATE_RE.test(s)) return null
  const d = Date.parse(s)
  return isNaN(d) ? null : d
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Returns true when a rule has enough data to be applied.
 * Rules with arity "none" (isEmpty, isNotEmpty) are always active.
 * Rules with arity "one" require a non-blank value.
 */
export function isRuleActive(rule: FilterRule): boolean {
  if (OPERATOR_ARITY[rule.operator] === "none") return true
  return rule.value !== undefined && rule.value.trim() !== ""
}

/**
 * Returns true when `row` matches `rule`.
 * Inactive rules (missing value for arity "one") always return true.
 */
export function matchesRule(row: Record<string, unknown>, rule: FilterRule): boolean {
  if (!isRuleActive(rule)) return true
  const rawVal = row[rule.column]

  switch (rule.operator) {
    case "contains":
      return cellText(rawVal).toLowerCase().includes((rule.value ?? "").toLowerCase())

    case "equals": {
      const rn = asFiniteNumber(rule.value ?? "")
      const vn = typeof rawVal === "number" ? rawVal : asFiniteNumber(cellText(rawVal))
      if (rn !== null && vn !== null) return vn === rn
      return cellText(rawVal).toLowerCase() === (rule.value ?? "").toLowerCase()
    }

    case "gt": {
      const rn = asFiniteNumber(rule.value ?? "")
      const vn = typeof rawVal === "number" ? rawVal : asFiniteNumber(cellText(rawVal))
      if (rn !== null && vn !== null) return vn > rn
      const rd = asDateMs(rule.value ?? "")
      const vd = typeof rawVal === "string" ? asDateMs(rawVal) : null
      if (rd !== null && vd !== null) return vd > rd
      return false
    }

    case "lt": {
      const rn = asFiniteNumber(rule.value ?? "")
      const vn = typeof rawVal === "number" ? rawVal : asFiniteNumber(cellText(rawVal))
      if (rn !== null && vn !== null) return vn < rn
      const rd = asDateMs(rule.value ?? "")
      const vd = typeof rawVal === "string" ? asDateMs(rawVal) : null
      if (rd !== null && vd !== null) return vd < rd
      return false
    }

    case "isEmpty":
      return isEmptyValue(rawVal)

    case "isNotEmpty":
      return !isEmptyValue(rawVal)
  }
}

/**
 * Filter `rows` by applying all active rules with AND logic.
 * Inactive rules are skipped (they match every row).
 * Returns `rows` unchanged when no rules are active.
 */
export function applyFilters(
  rows: Record<string, unknown>[],
  rules: FilterRule[],
): Record<string, unknown>[] {
  const active = rules.filter(isRuleActive)
  if (active.length === 0) return rows
  return rows.filter((row) => active.every((rule) => matchesRule(row, rule)))
}

const OPERATOR_LABEL: Record<FilterOperator, string> = {
  contains: "contains",
  equals: "is",
  gt: ">",
  lt: "<",
  isEmpty: "is empty",
  isNotEmpty: "is not empty",
}

/**
 * Human-readable chip description for a rule.
 * Example: describeRule({ operator: "gt", value: "20" }, "Price") returns "Price > 20".
 */
export function describeRule(rule: FilterRule, label: string): string {
  const op = OPERATOR_LABEL[rule.operator]
  if (OPERATOR_ARITY[rule.operator] === "none") return `${label} ${op}`
  return `${label} ${op} ${rule.value ?? ""}`
}

/**
 * Infer the most useful operators for a column given sample values.
 * Returns a subset of FilterOperator ordered from most to least useful.
 */
export function operatorsFor(sample: unknown[]): FilterOperator[] {
  const nonNull = sample.filter((v) => v !== null && v !== undefined)
  if (nonNull.length === 0) return ["isEmpty", "isNotEmpty"]
  const allNumeric = nonNull.every((v) => typeof v === "number")
  const allString = nonNull.every((v) => typeof v === "string")
  const allDates = allString && nonNull.every((v) => ISO_DATE_RE.test(v as string))
  if (allNumeric) return ["equals", "gt", "lt", "isEmpty", "isNotEmpty"]
  if (allDates) return ["equals", "gt", "lt", "isEmpty", "isNotEmpty"]
  return ["contains", "equals", "isEmpty", "isNotEmpty"]
}
