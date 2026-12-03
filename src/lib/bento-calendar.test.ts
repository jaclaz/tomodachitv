import { describe, expect, it } from "vitest";
import { bentoYears, calendarMonths, latestBentoYear } from "./bento-calendar";

describe("Bento editions", () => {
  it("never offers editions before 2026", () => {
    expect(bentoYears([2028, 2026, 2025, 2024, 2026], new Date("2029-01-01T00:00:00Z"))).toEqual([2028, 2026]);
  });
  it("keeps the 2026 launch edition available before the year ends", () => {
    expect(latestBentoYear(new Date("2026-12-03T13:00:00Z"))).toBe(2026);
  });
  it("releases the following edition only on January 1 of the next year", () => {
    expect(bentoYears([2026, 2027], new Date("2027-12-31T23:59:59Z"))).toEqual([2026]);
    expect(bentoYears([2026, 2027], new Date("2028-01-01T00:00:00Z"))).toEqual([2027, 2026]);
  });
});
describe("Bento activity calendar", () => {
  it("places 2026 January 1 on Thursday and preserves actual viewing minutes", () => {
    const january = calendarMonths(2026, [{ date: "2026-01-01", minutes: 240 }])[0];
    expect(january?.offset).toBe(3);
    expect(january?.days[0]).toEqual({ date: "2026-01-01", minutes: 240, level: 3 });
    expect(january?.days[1]?.minutes).toBe(0);
  });
  it("includes February 29 only in leap years", () => {
    expect(calendarMonths(2028, [])[1]?.days).toHaveLength(29);
    expect(calendarMonths(2026, [])[1]?.days).toHaveLength(28);
  });
});