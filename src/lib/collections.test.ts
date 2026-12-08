import { describe, expect, it } from "vitest";
import { categorize, collectionProgress, filterByCategories, marvelMovieCategory } from "./collections";

const m = (id: number, release_date: string | null) => ({
  id, media_type: "movie" as const, title: `T${id}`, poster_path: null, release_date, category: "movie" as const,
});

describe("collectionProgress", () => {
  const items = [m(3, "2010-01-01"), m(1, "2001-01-01"), m(2, "2005-01-01"), m(4, "2030-01-01"), m(5, null)];
  it("counts only released titles and picks the earliest unwatched as next", () => {
    const p = collectionProgress(items, new Set(["movie:1"]), "2026-12-08");
    expect(p.total).toBe(3);
    expect(p.watched).toBe(1);
    expect(p.next?.id).toBe(2);
    expect(p.upcoming.map((i) => i.id)).toEqual([4, 5]);
  });
  it("has no next when every released title is watched", () => {
    const p = collectionProgress(items, new Set(["movie:1", "movie:2", "movie:3"]), "2026-12-08");
    expect(p.watched).toBe(3);
    expect(p.next).toBeNull();
  });
});

describe("categories", () => {
  it("classifies documentaries and talk shows as extras", () => {
    expect(categorize("movie", [99])).toBe("extra");
    expect(categorize("tv", [10767])).toBe("extra");
    expect(categorize("tv", [18])).toBe("series");
    expect(categorize("movie", [28])).toBe("movie");
    expect(categorize("movie", [28], "Marvel One-Shot: Agent Carter")).toBe("extra");
    expect(categorize("movie", [35, 878], "Team Thor: Part 2")).toBe("extra");
    expect(categorize("movie", [35, 14], "Team Darryl")).toBe("extra");
    expect(categorize("movie", [16, 35], "Groot Takes a Bath")).toBe("extra");
    expect(categorize("tv", [16, 35], "I Am Groot")).toBe("extra");
    expect(categorize("movie", [35, 878], "The Guardians of the Galaxy Holiday Special")).toBe("extra");
    expect(categorize("movie", [28], "Avengers: Endgame")).toBe("movie");
    expect(categorize("tv", [10765], "Loki")).toBe("series");
  });
  it("follows only the chosen parts, everything when none chosen", () => {
    const items = [{ ...m(1, "2001-01-01") }, { ...m(2, "2002-01-01"), category: "extra" as const }];
    expect(filterByCategories(items, ["movie"]).map((i) => i.id)).toEqual([1]);
    expect(filterByCategories(items, null)).toHaveLength(2);
  });
});

describe("MCU theatrical features", () => {
  const released = m(894205, "2022-09-25");
  it("moves films under one hour into specials, including theatrical shorts", () => {
    expect(marvelMovieCategory(released, 55, false, "2026-12-08")).toBe("extra");
    expect(marvelMovieCategory(released, 59, true, "2026-12-08")).toBe("extra");
    expect(marvelMovieCategory(released, 60, true, "2026-12-08")).toBe("movie");
  });
  it("requires a cinema release even for longer titles", () => {
    expect(marvelMovieCategory(released, 63, false, "2026-12-08")).toBe("extra");
    expect(marvelMovieCategory(released, null, true, "2026-12-08")).toBe("extra");
  });
  it("preserves series, existing extras and announced films", () => {
    expect(marvelMovieCategory({ ...released, media_type: "tv", category: "series" }, 45, false)).toBe("series");
    expect(marvelMovieCategory({ ...released, category: "extra" }, 90, true)).toBe("extra");
    expect(marvelMovieCategory(m(1, "2030-01-01"), 0, false, "2026-12-08")).toBe("movie");
  });
  it("excludes reclassified shorts from movies-only progress", () => {
    const short = { ...released, category: marvelMovieCategory(released, 55, false, "2026-12-08") };
    const feature = m(1726, "2008-05-02");
    const progress = collectionProgress(filterByCategories([short, feature], ["movie"]), new Set(["movie:894205"]), "2026-12-08");
    expect(progress.total).toBe(1);
    expect(progress.watched).toBe(0);
    expect(progress.next?.id).toBe(1726);
  });
});
