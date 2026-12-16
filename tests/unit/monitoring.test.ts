import { describe, expect, it } from "vitest"
import {
  median,
  fillRate,
  fieldFillRates,
  fillRateChanges,
  countDelta,
  detectChanges,
  compareFields,
} from "@/registry/datacn/lib/monitoring"

// ─── median ───────────────────────────────────────────────────────────────────

describe("median", () => {
  it("returns 0 for an empty array", () => {
    expect(median([])).toBe(0)
  })

  it("returns the single value for a one-element array", () => {
    expect(median([42])).toBe(42)
  })

  it("returns the middle element for an odd-length array", () => {
    expect(median([1, 3, 2])).toBe(2)
  })

  it("returns the average of the two middle elements for an even-length array", () => {
    expect(median([1, 2, 3, 4])).toBe(2.5)
  })

  it("does not mutate the input array", () => {
    const values = [5, 1, 3]
    median(values)
    expect(values).toEqual([5, 1, 3])
  })

  it("handles negative values", () => {
    expect(median([-3, -1, -2])).toBe(-2)
  })

  it("handles duplicate values", () => {
    expect(median([2, 2, 2, 2])).toBe(2)
  })
})

// ─── fillRate ─────────────────────────────────────────────────────────────────

describe("fillRate", () => {
  it("returns 0 for an empty items array", () => {
    expect(fillRate([], "name")).toBe(0)
  })

  it("returns 1 when all values are present", () => {
    const items = [{ name: "Alice" }, { name: "Bob" }]
    expect(fillRate(items, "name")).toBe(1)
  })

  it("returns 0 when all values are null", () => {
    const items = [{ name: null }, { name: null }]
    expect(fillRate(items, "name")).toBe(0)
  })

  it("returns 0 when all values are undefined", () => {
    const items = [{ other: 1 }, { other: 2 }]
    expect(fillRate(items, "name")).toBe(0)
  })

  it("treats empty string as empty", () => {
    const items = [{ name: "" }, { name: "Alice" }]
    expect(fillRate(items, "name")).toBe(0.5)
  })

  it("treats whitespace-only string as empty", () => {
    const items = [{ name: "   " }, { name: "Alice" }]
    expect(fillRate(items, "name")).toBe(0.5)
  })

  it("treats empty array as empty", () => {
    const items = [{ tags: [] }, { tags: ["a"] }]
    expect(fillRate(items, "tags")).toBe(0.5)
  })

  it("treats 0 as filled (not empty)", () => {
    const items = [{ score: 0 }, { score: 100 }]
    expect(fillRate(items, "score")).toBe(1)
  })

  it("treats false as filled (not empty)", () => {
    const items = [{ active: false }, { active: true }]
    expect(fillRate(items, "active")).toBe(1)
  })

  it("returns a fractional rate", () => {
    const items = [
      { price: 10 },
      { price: null },
      { price: 20 },
      { price: null },
    ]
    expect(fillRate(items, "price")).toBe(0.5)
  })
})

// ─── fieldFillRates ───────────────────────────────────────────────────────────

describe("fieldFillRates", () => {
  it("returns an empty object for an empty items array", () => {
    expect(fieldFillRates([])).toEqual({})
  })

  it("returns fill rates for all fields in the first row", () => {
    const items = [{ name: "Alice", age: 30 }]
    const rates = fieldFillRates(items)
    expect(rates.name).toBe(1)
    expect(rates.age).toBe(1)
  })

  it("discovers fields from all rows, not just the first", () => {
    const items = [{ name: "Alice" }, { name: "Bob", age: 30 }]
    const rates = fieldFillRates(items)
    expect(rates.name).toBe(1)
    expect(rates.age).toBe(0.5)
  })

  it("handles all-empty fields", () => {
    const items = [{ price: null }, { price: null }]
    const rates = fieldFillRates(items)
    expect(rates.price).toBe(0)
  })

  it("handles nested objects as single values (not recursed)", () => {
    const items = [{ address: { city: "NY" } }, { address: null }]
    const rates = fieldFillRates(items)
    expect(rates.address).toBe(0.5)
  })
})

// ─── fillRateChanges ──────────────────────────────────────────────────────────

describe("fillRateChanges", () => {
  it("returns an empty array when nothing dropped", () => {
    const current = { name: 0.9, price: 0.8 }
    const baseline = { name: 0.9, price: 0.8 }
    expect(fillRateChanges(current, baseline)).toEqual([])
  })

  it("detects a drop exceeding the default threshold (5pp)", () => {
    const current = { price: 0.5 }
    const baseline = { price: 0.9 }
    const changes = fillRateChanges(current, baseline)
    expect(changes).toHaveLength(1)
    expect(changes[0].field).toBe("price")
    expect(changes[0].currentRate).toBe(0.5)
    expect(changes[0].baselineRate).toBe(0.9)
    expect(changes[0].delta).toBeCloseTo(-0.4)
  })

  it("ignores a drop within the threshold", () => {
    const current = { price: 0.86 }
    const baseline = { price: 0.9 }
    expect(fillRateChanges(current, baseline, 0.05)).toEqual([])
  })

  it("respects a custom threshold", () => {
    const current = { price: 0.8 }
    const baseline = { price: 0.9 }
    const changes = fillRateChanges(current, baseline, 0.05)
    expect(changes).toHaveLength(1)
  })

  it("ignores fields that improved", () => {
    const current = { name: 1.0 }
    const baseline = { name: 0.5 }
    expect(fillRateChanges(current, baseline)).toEqual([])
  })

  it("treats a missing baseline field as 0", () => {
    const current = { newField: 0.5 }
    const baseline: Record<string, number> = {}
    // 0.5 - 0 = +0.5 improvement, not a drop
    expect(fillRateChanges(current, baseline)).toEqual([])
  })

  it("handles empty current and baseline", () => {
    expect(fillRateChanges({}, {})).toEqual([])
  })
})

// ─── countDelta ───────────────────────────────────────────────────────────────

describe("countDelta", () => {
  it("computes delta and deltaPercent correctly", () => {
    const result = countDelta(80, 100)
    expect(result.current).toBe(80)
    expect(result.baseline).toBe(100)
    expect(result.delta).toBe(-20)
    expect(result.deltaPercent).toBeCloseTo(-0.2)
  })

  it("handles positive delta", () => {
    const result = countDelta(120, 100)
    expect(result.delta).toBe(20)
    expect(result.deltaPercent).toBeCloseTo(0.2)
  })

  it("returns deltaPercent of 0 when baseline is 0 (no division by zero)", () => {
    const result = countDelta(5, 0)
    expect(result.deltaPercent).toBe(0)
  })

  it("handles zero current and zero baseline", () => {
    const result = countDelta(0, 0)
    expect(result.delta).toBe(0)
    expect(result.deltaPercent).toBe(0)
  })
})

// ─── detectChanges ────────────────────────────────────────────────────────────

describe("detectChanges", () => {
  const prev = [
    { id: "1", name: "Alice", price: 10 },
    { id: "2", name: "Bob", price: 20 },
    { id: "3", name: "Carol", price: 30 },
  ]
  const curr = [
    { id: "1", name: "Alice", price: 15 }, // changed: price
    { id: "2", name: "Bob", price: 20 },   // unchanged
    { id: "4", name: "Dave", price: 40 },  // added
    // id=3 removed
  ]

  it("detects added items", () => {
    const { added } = detectChanges(prev, curr, "id")
    expect(added).toHaveLength(1)
    expect(added[0].id).toBe("4")
  })

  it("detects removed items", () => {
    const { removed } = detectChanges(prev, curr, "id")
    expect(removed).toHaveLength(1)
    expect(removed[0].id).toBe("3")
  })

  it("detects changed items with per-field diffs", () => {
    const { changed } = detectChanges(prev, curr, "id")
    expect(changed).toHaveLength(1)
    expect(changed[0].key).toBe("1")
    expect(changed[0].changedFields).toHaveLength(1)
    expect(changed[0].changedFields[0].field).toBe("price")
    expect(changed[0].changedFields[0].oldValue).toBe(10)
    expect(changed[0].changedFields[0].newValue).toBe(15)
  })

  it("does not report unchanged items as changed", () => {
    const { changed } = detectChanges(prev, curr, "id")
    const ids = changed.map((c) => c.key)
    expect(ids).not.toContain("2")
  })

  it("accepts a key function instead of a field name", () => {
    const { added, removed, changed } = detectChanges(
      prev,
      curr,
      (item) => String(item.id),
    )
    expect(added).toHaveLength(1)
    expect(removed).toHaveLength(1)
    expect(changed).toHaveLength(1)
  })

  it("returns all added when previous is empty", () => {
    const { added, removed, changed } = detectChanges([], curr, "id")
    expect(added).toHaveLength(curr.length)
    expect(removed).toHaveLength(0)
    expect(changed).toHaveLength(0)
  })

  it("returns all removed when current is empty", () => {
    const { added, removed, changed } = detectChanges(prev, [], "id")
    expect(added).toHaveLength(0)
    expect(removed).toHaveLength(prev.length)
    expect(changed).toHaveLength(0)
  })

  it("handles both arrays empty", () => {
    const { added, removed, changed } = detectChanges([], [], "id")
    expect(added).toHaveLength(0)
    expect(removed).toHaveLength(0)
    expect(changed).toHaveLength(0)
  })

  it("handles duplicate keys by using last value (silent dedup)", () => {
    const withDups = [
      { id: "1", name: "Alice" },
      { id: "1", name: "Alice Updated" },
    ]
    // last value wins: id=1 -> "Alice Updated" in prev map
    const { changed } = detectChanges(withDups, [{ id: "1", name: "Alice Updated" }], "id")
    expect(changed).toHaveLength(0)
  })
})

// ─── compareFields ────────────────────────────────────────────────────────────

describe("compareFields", () => {
  it("returns an empty array when items are identical", () => {
    const item = { name: "Alice", price: 10 }
    expect(compareFields(item, { ...item })).toHaveLength(0)
  })

  it("detects a changed field", () => {
    const diffs = compareFields({ price: 10 }, { price: 20 })
    expect(diffs).toHaveLength(1)
    expect(diffs[0].field).toBe("price")
    expect(diffs[0].oldValue).toBe(10)
    expect(diffs[0].newValue).toBe(20)
  })

  it("detects a field present in new but absent in old", () => {
    const diffs = compareFields({}, { name: "Alice" })
    expect(diffs).toHaveLength(1)
    expect(diffs[0].field).toBe("name")
    expect(diffs[0].oldValue).toBeUndefined()
    expect(diffs[0].newValue).toBe("Alice")
  })

  it("detects a field present in old but absent in new", () => {
    const diffs = compareFields({ name: "Alice" }, {})
    expect(diffs).toHaveLength(1)
    expect(diffs[0].field).toBe("name")
    expect(diffs[0].oldValue).toBe("Alice")
    expect(diffs[0].newValue).toBeUndefined()
  })

  it("handles both items empty", () => {
    expect(compareFields({}, {})).toHaveLength(0)
  })

  it("uses strict equality (null !== undefined)", () => {
    const diffs = compareFields({ value: null }, { value: undefined })
    expect(diffs).toHaveLength(1)
  })

  it("handles nested objects as opaque values (reference comparison)", () => {
    const nested = { city: "NY" }
    // Same reference -> no diff
    const diffs = compareFields({ address: nested }, { address: nested })
    expect(diffs).toHaveLength(0)
    // Different reference, same shape -> reported as changed
    const diffs2 = compareFields({ address: { city: "NY" } }, { address: { city: "NY" } })
    expect(diffs2).toHaveLength(1)
  })
})
