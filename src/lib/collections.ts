export type CollectionKind = "tmdb_collection" | "person" | "curated";

export interface CollectionEntry {
  id: number;
  media_type: "movie" | "tv";
  title: string;
  poster_path: string | null;
  release_date: string | null;
  category: CollectionCategory;
}

export type CollectionCategory = "movie" | "series" | "extra";
export const COLLECTION_CATEGORIES: CollectionCategory[] = ["movie", "series", "extra"];
export const CATEGORY_LABELS: Record<CollectionCategory, string> = { movie: "Movies", series: "Series", extra: "Specials & docs" };

// Documentary, talk, news, reality: interviews, making-ofs and specials.
const EXTRA_GENRES = new Set([99, 10767, 10763, 10764]);
// Short tie-ins aren't feature films or full series: Marvel One-Shots, the
// Team Thor / Team Darryl mockuments, the I Am Groot shorts, TV specials.
const EXTRA_TITLE = /one[-\s]?shot|\bgroot\b|^team\s|holiday special|tv special/i;
export function categorize(media_type: "movie" | "tv", genre_ids: number[] = [], title = ""): CollectionCategory {
  if (genre_ids.some((g) => EXTRA_GENRES.has(g))) return "extra";
  if (EXTRA_TITLE.test(title)) return "extra";
  return media_type === "tv" ? "series" : "movie";
}

/** MCU Movies contains theatrical features; announced titles remain upcoming. */
export function marvelMovieCategory(
  entry: CollectionEntry,
  runtime: number | null,
  theatrical: boolean,
  today = new Date().toISOString().slice(0, 10),
): CollectionCategory {
  if (entry.category !== "movie" || entry.media_type !== "movie") return entry.category;
  if (!entry.release_date || entry.release_date > today) return entry.category;
  return runtime !== null && runtime >= 60 && theatrical ? "movie" : "extra";
}

/** null/empty selection means "everything". */
export function filterByCategories<T extends CollectionEntry>(items: T[], cats: string[] | null | undefined): T[] {
  if (!cats?.length) return items;
  return items.filter((i) => cats.includes(i.category));
}

export interface CollectionProgress<T extends CollectionEntry = CollectionEntry> {
  /** Released titles only; upcoming ones don't count against progress. */
  total: number;
  watched: number;
  next: T | null;
  upcoming: T[];
}

export const entryKey = (e: { media_type: string; id: number }) => `${e.media_type}:${e.id}`;

/** Sorts by release date (undated last) and computes progress over released titles. */
export function collectionProgress<T extends CollectionEntry>(
  items: T[],
  watched: Set<string>,
  today: string = new Date().toISOString().slice(0, 10),
): CollectionProgress<T> {
  const sorted = sortByRelease(items);
  const released = sorted.filter((i) => i.release_date && i.release_date <= today);
  const upcoming = sorted.filter((i) => !i.release_date || i.release_date > today);
  const done = released.filter((i) => watched.has(entryKey(i))).length;
  return {
    total: released.length,
    watched: done,
    next: released.find((i) => !watched.has(entryKey(i))) ?? null,
    upcoming,
  };
}

export function sortByRelease<T extends CollectionEntry>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (!a.release_date) return b.release_date ? 1 : 0;
    if (!b.release_date) return -1;
    return a.release_date.localeCompare(b.release_date);
  });
}
