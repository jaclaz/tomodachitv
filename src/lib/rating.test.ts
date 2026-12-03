import { describe, expect, it } from "vitest";
import { normalizeRating } from "./rating";

describe("normalizeRating", () => {
  it("keeps 0 as a valid score", () => expect(normalizeRating(0)).toBe(0));
  it("clamps to 0..5", () => {
    expect(normalizeRating(-2)).toBe(0);
    expect(normalizeRating(7)).toBe(5);
  });
  it("rounds to half steps", () => expect(normalizeRating(3.3)).toBe(3.5));
});
