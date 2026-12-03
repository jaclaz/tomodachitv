import { describe, expect, it } from "vitest";
import { groupRewatches, isBulkDay, timeBreakdown, timeComparisons } from "./bento";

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

describe("rewatch grouping", () => {
  const col = { id: 119, name: "The Lord of the Rings Collection", poster_path: null };
  const mv = (id: number, times: number) => ({ key: `movie:${id}`, tmdb_id: id, media_type: "movie", season_number: null, title: `M${id}`, poster_path: null, times, collection: col });
  it("merges a trilogy rewatched the same number of times into one", () => {
    const r = groupRewatches([mv(1, 2), mv(2, 2), mv(3, 2)]);
    expect(r).toHaveLength(1);
    expect(r[0].title).toBe("The Lord of the Rings");
  });
  it("keeps collection movies apart when counts differ", () => {
    expect(groupRewatches([mv(1, 2), mv(2, 1)])).toHaveLength(2);
  });
  it("preserves total rewatch hours when trilogy movies become one entry", () => {
    const grouped = groupRewatches([{ ...mv(1, 2), minutes: 240 }, { ...mv(2, 2), minutes: 300 }, { ...mv(3, 2), minutes: 360 }]);
    expect(grouped[0]?.minutes).toBe(900);
    expect(grouped[0]?.times).toBe(2);
    expect(grouped[0]?.parts).toBe(3);
  });
  it("keeps show seasons separate and caps at 5", () => {
    const seasons = [1, 2, 3, 4, 5, 6].map((n) => ({ key: `tv:9:${n}`, tmdb_id: 9, media_type: "tv", season_number: n, title: "S", poster_path: null, times: 1 }));
    expect(groupRewatches(seasons)).toHaveLength(5);
  });
});
