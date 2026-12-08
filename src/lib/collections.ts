export type CollectionKind = "tmdb_collection" | "person" | "curated";

export interface CollectionEntry {
  id: number;
  media_type: "movie" | "tv";
  title: string;
  poster_path: string | null;
  release_date: string | null;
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
