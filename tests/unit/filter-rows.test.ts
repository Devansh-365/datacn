import { describe, expect, it } from "vitest"
import {
  applyFilters,
  describeRule,
  isRuleActive,
  matchesRule,
  OPERATOR_ARITY,
  operatorsFor,
} from "@/registry/datacn/lib/filter-rows"
import type { FilterRule } from "@/registry/datacn/lib/filter-rows"

// ─── isRuleActive ─────────────────────────────────────────────────────────────

describe("isRuleActive", () => {
  it("returns true for isEmpty operator (arity none)", () => {
    expect(isRuleActive({ id: "1", column: "x", operator: "isEmpty" })).toBe(true)
  })

  it("returns true for isNotEmpty operator (arity none)", () => {
    expect(isRuleActive({ id: "1", column: "x", operator: "isNotEmpty" })).toBe(true)
  })

  it("returns false for contains with no value", () => {
    expect(isRuleActive({ id: "1", column: "x", operator: "contains" })).toBe(false)
  })

  it("returns false for contains with blank value", () => {
    expect(isRuleActive({ id: "1", column: "x", operator: "contains", value: "  " })).toBe(false)
  })

  it("returns true for contains with a non-blank value", () => {
    expect(isRuleActive({ id: "1", column: "x", operator: "contains", value: "foo" })).toBe(true)
  })
})

// ─── matchesRule: contains ────────────────────────────────────────────────────

describe("matchesRule: contains", () => {
  it("matches a substring case-insensitively", () => {
    const rule: FilterRule = { id: "1", column: "name", operator: "contains", value: "al" }
    expect(matchesRule({ name: "Alpha" }, rule)).toBe(true)
    expect(matchesRule({ name: "ALPHA" }, rule)).toBe(true)
    expect(matchesRule({ name: "Beta" }, rule)).toBe(false)
  })

  it("returns true for an inactive rule (no value)", () => {
    const rule: FilterRule = { id: "1", column: "name", operator: "contains" }
    expect(matchesRule({ name: "Beta" }, rule)).toBe(true)
  })

  it("handles null values as empty string (no match)", () => {
    const rule: FilterRule = { id: "1", column: "name", operator: "contains", value: "foo" }
    expect(matchesRule({ name: null }, rule)).toBe(false)
  })

  it("handles undefined column as empty string (no match)", () => {
    const rule: FilterRule = { id: "1", column: "missing", operator: "contains", value: "foo" }
    expect(matchesRule({ name: "foo" }, rule)).toBe(false)
  })
})

// ─── matchesRule: equals ──────────────────────────────────────────────────────

describe("matchesRule: equals", () => {
  it("compares numbers numerically", () => {
    const rule: FilterRule = { id: "1", column: "price", operator: "equals", value: "10" }
    expect(matchesRule({ price: 10 }, rule)).toBe(true)
    expect(matchesRule({ price: 11 }, rule)).toBe(false)
  })

  it("0 does not equal false (no loose coercion)", () => {
    const rule: FilterRule = { id: "1", column: "v", operator: "equals", value: "0" }
    expect(matchesRule({ v: false }, rule)).toBe(false)
  })

  it("compares strings case-insensitively", () => {
    const rule: FilterRule = { id: "1", column: "name", operator: "equals", value: "BETA" }
    expect(matchesRule({ name: "beta" }, rule)).toBe(true)
    expect(matchesRule({ name: "alpha" }, rule)).toBe(false)
  })

  it("matches numeric string stored as number", () => {
    const rule: FilterRule = { id: "1", column: "count", operator: "equals", value: "42" }
    expect(matchesRule({ count: 42 }, rule)).toBe(true)
  })
})

// ─── matchesRule: gt / lt ─────────────────────────────────────────────────────

describe("matchesRule: gt and lt", () => {
  it("gt: numeric comparison", () => {
    const rule: FilterRule = { id: "1", column: "price", operator: "gt", value: "15" }
    expect(matchesRule({ price: 20 }, rule)).toBe(true)
    expect(matchesRule({ price: 10 }, rule)).toBe(false)
    expect(matchesRule({ price: 15 }, rule)).toBe(false)
  })

  it("lt: numeric comparison", () => {
    const rule: FilterRule = { id: "1", column: "price", operator: "lt", value: "15" }
    expect(matchesRule({ price: 10 }, rule)).toBe(true)
    expect(matchesRule({ price: 20 }, rule)).toBe(false)
  })

  it("gt: date comparison via ISO strings", () => {
    const rule: FilterRule = { id: "1", column: "date", operator: "gt", value: "2026-06-01" }
    expect(matchesRule({ date: "2026-07-01" }, rule)).toBe(true)
    expect(matchesRule({ date: "2026-05-01" }, rule)).toBe(false)
  })

  it("lt: date comparison", () => {
    const rule: FilterRule = { id: "1", column: "date", operator: "lt", value: "2026-06-01" }
    expect(matchesRule({ date: "2026-05-01" }, rule)).toBe(true)
    expect(matchesRule({ date: "2026-07-01" }, rule)).toBe(false)
  })

  it("non-comparable values return false", () => {
    const rule: FilterRule = { id: "1", column: "name", operator: "gt", value: "10" }
    expect(matchesRule({ name: "Alpha" }, rule)).toBe(false)
  })
})

// ─── matchesRule: isEmpty / isNotEmpty ────────────────────────────────────────

describe("matchesRule: isEmpty and isNotEmpty", () => {
  const emptyRule: FilterRule = { id: "1", column: "v", operator: "isEmpty" }
  const notEmptyRule: FilterRule = { id: "2", column: "v", operator: "isNotEmpty" }

  it("null is empty", () => {
    expect(matchesRule({ v: null }, emptyRule)).toBe(true)
    expect(matchesRule({ v: null }, notEmptyRule)).toBe(false)
  })

  it("undefined is empty", () => {
    expect(matchesRule({ v: undefined }, emptyRule)).toBe(true)
    expect(matchesRule({}, emptyRule)).toBe(true)
  })

  it("empty string is empty", () => {
    expect(matchesRule({ v: "" }, emptyRule)).toBe(true)
    expect(matchesRule({ v: "  " }, emptyRule)).toBe(true)
  })

  it("empty array is empty", () => {
    expect(matchesRule({ v: [] }, emptyRule)).toBe(true)
    expect(matchesRule({ v: ["item"] }, emptyRule)).toBe(false)
  })

  it("0 is not empty", () => {
    expect(matchesRule({ v: 0 }, emptyRule)).toBe(false)
    expect(matchesRule({ v: 0 }, notEmptyRule)).toBe(true)
  })

  it("false is not empty", () => {
    expect(matchesRule({ v: false }, emptyRule)).toBe(false)
    expect(matchesRule({ v: false }, notEmptyRule)).toBe(true)
  })

  it("non-empty string is not empty", () => {
    expect(matchesRule({ v: "hello" }, notEmptyRule)).toBe(true)
  })
})

// ─── applyFilters ─────────────────────────────────────────────────────────────

const rows = [
  { name: "Alpha", price: 30, tags: ["a", "b"] },
  { name: "Beta", price: 10, tags: [] },
  { name: "Gamma", price: 20, tags: null },
]

describe("applyFilters", () => {
  it("returns all rows when rules is empty", () => {
    expect(applyFilters(rows, [])).toEqual(rows)
  })

  it("returns all rows when all rules are inactive", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "name", operator: "contains" },
    ]
    expect(applyFilters(rows, rules)).toEqual(rows)
  })

  it("applies a single contains rule", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "name", operator: "contains", value: "al" },
    ]
    expect(applyFilters(rows, rules)).toEqual([rows[0]])
  })

  it("applies AND logic across multiple rules", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "price", operator: "gt", value: "15" },
      { id: "2", column: "name", operator: "contains", value: "al" },
    ]
    // Alpha (30 > 15, contains "al") passes; Gamma (20 > 15, no "al") does not
    expect(applyFilters(rows, rules)).toEqual([rows[0]])
  })

  it("isEmpty filters rows with null or empty arrays", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "tags", operator: "isEmpty" },
    ]
    expect(applyFilters(rows, rules)).toEqual([rows[1], rows[2]])
  })

  it("isNotEmpty filters rows with non-empty arrays", () => {
    const rules: FilterRule[] = [
      { id: "1", column: "tags", operator: "isNotEmpty" },
    ]
    expect(applyFilters(rows, rules)).toEqual([rows[0]])
  })
})

// ─── describeRule ─────────────────────────────────────────────────────────────

describe("describeRule", () => {
  it("contains: label + op + value", () => {
    const rule: FilterRule = { id: "1", column: "name", operator: "contains", value: "foo" }
    expect(describeRule(rule, "Name")).toBe("Name contains foo")
  })

  it("equals: uses 'is'", () => {
    const rule: FilterRule = { id: "1", column: "price", operator: "equals", value: "10" }
    expect(describeRule(rule, "Price")).toBe("Price is 10")
  })

  it("gt: uses '>'", () => {
    const rule: FilterRule = { id: "1", column: "price", operator: "gt", value: "20" }
    expect(describeRule(rule, "Price")).toBe("Price > 20")
  })

  it("lt: uses '<'", () => {
    const rule: FilterRule = { id: "1", column: "price", operator: "lt", value: "20" }
    expect(describeRule(rule, "Price")).toBe("Price < 20")
  })

  it("isEmpty: no value appended", () => {
    const rule: FilterRule = { id: "1", column: "tags", operator: "isEmpty" }
    expect(describeRule(rule, "Tags")).toBe("Tags is empty")
  })

  it("isNotEmpty: no value appended", () => {
    const rule: FilterRule = { id: "1", column: "tags", operator: "isNotEmpty" }
    expect(describeRule(rule, "Tags")).toBe("Tags is not empty")
  })
})

// ─── operatorsFor ─────────────────────────────────────────────────────────────

describe("operatorsFor", () => {
  it("returns isEmpty and isNotEmpty for all-null sample", () => {
    expect(operatorsFor([null, null, undefined])).toEqual(["isEmpty", "isNotEmpty"])
  })

  it("returns numeric operators for a numeric sample", () => {
    const ops = operatorsFor([1, 2, 3])
    expect(ops).toContain("equals")
    expect(ops).toContain("gt")
    expect(ops).toContain("lt")
  })

  it("returns date operators for ISO date strings", () => {
    const ops = operatorsFor(["2026-01-01", "2026-06-15"])
    expect(ops).toContain("gt")
    expect(ops).toContain("lt")
  })

  it("returns text operators for a string sample", () => {
    const ops = operatorsFor(["Alpha", "Beta"])
    expect(ops).toContain("contains")
    expect(ops).not.toContain("gt")
  })

  it("returns isEmpty for an empty sample", () => {
    expect(operatorsFor([])).toContain("isEmpty")
  })
})

// ─── OPERATOR_ARITY ──────────────────────────────────────────────────────────

describe("OPERATOR_ARITY", () => {
  it("isEmpty and isNotEmpty have arity none", () => {
    expect(OPERATOR_ARITY.isEmpty).toBe("none")
    expect(OPERATOR_ARITY.isNotEmpty).toBe("none")
  })

  it("contains, equals, gt, lt have arity one", () => {
    expect(OPERATOR_ARITY.contains).toBe("one")
    expect(OPERATOR_ARITY.equals).toBe("one")
    expect(OPERATOR_ARITY.gt).toBe("one")
    expect(OPERATOR_ARITY.lt).toBe("one")
  })
})
