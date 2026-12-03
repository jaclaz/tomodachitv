import { describe, expect, it } from "vitest";
import { isBulkDay, timeBreakdown, timeComparisons } from "./bento";

describe("bento time", () => {
  it("breaks minutes into hours, days, months and % of year", () => {
    const t = timeBreakdown(1440 * 73);
    expect(t.hours).toBe(1752);
    expect(t.days).toBe(73);
    expect(t.percentOfYear).toBe(20);
    expect(t.months).toBe(2.4);
  });
  it("gives several comparisons, each worth at least one unit", () => {
    const c = timeComparisons(686 * 36);
    expect(c.length).toBe(3);
    expect(c.every((x) => x.count >= 1)).toBe(true);
  });
  it("gives no comparison under 30 minutes", () => {
    expect(timeComparisons(20)).toEqual([]);
  });
});

describe("bulk days", () => {
  it("flags days logged in bulk", () => {
    expect(isBulkDay(4565, 100000)).toBe(true);
    expect(isBulkDay(10, 1500)).toBe(true);
    expect(isBulkDay(12, 500)).toBe(false);
  });
});
