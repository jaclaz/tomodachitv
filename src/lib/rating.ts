/** Onigiri score: 0 to 5 in half steps. 0 is a real score, distinct from "not rated". */
export const RATING_STEPS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

export function normalizeRating(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.min(5, Math.max(0, value)) * 2) / 2;
}
