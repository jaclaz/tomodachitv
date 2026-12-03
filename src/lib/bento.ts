// Pure helpers for Tomodachi Bento (yearly recap). Client-safe.

export const TMDB_GENRES: Record<number, string> = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
  27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Sci-Fi",
  10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western",
  10759: "Action & Adventure", 10762: "Kids", 10763: "News", 10764: "Reality",
  10765: "Sci-Fi & Fantasy", 10766: "Soap", 10767: "Talk", 10768: "War & Politics",
};

export interface TimeBreakdown {
  minutes: number;
  hours: number;
  days: number;
  months: number;
  percentOfYear: number;
}

export function timeBreakdown(minutes: number): TimeBreakdown {
  const m = Math.max(0, Math.round(minutes));
  return {
    minutes: m,
    hours: Math.round((m / 60) * 10) / 10,
    days: Math.round((m / 1440) * 10) / 10,
    months: Math.round((m / (1440 * 30.44)) * 100) / 100,
    percentOfYear: Math.round((m / (1440 * 365)) * 1000) / 10,
  };
}

interface Unit { icon: "ring" | "bolt" | "plane" | "orbit" | "ball" | "book" | "box"; minutes: number; text: (n: string) => string }

const UNITS: Unit[] = [
  { icon: "ring", minutes: 686, text: (n) => `The extended Lord of the Rings trilogy ${n} times in a row` },
  { icon: "bolt", minutes: 1179, text: (n) => `All 8 Harry Potter films ${n} times` },
  { icon: "plane", minutes: 780, text: (n) => `${n} direct flights Rome → Tokyo` },
  { icon: "orbit", minutes: 92, text: (n) => `${n} orbits of the ISS around Earth` },
  { icon: "ball", minutes: 105, text: (n) => `${n} full football matches, stoppage time included` },
  { icon: "book", minutes: 480, text: (n) => `Reading ${n} average-length novels` },
  { icon: "box", minutes: 30, text: (n) => `Carefully preparing ${n} bento boxes` },
];

/** Comparisons whose count is at least 1, most "tangible" (smallest count ≥ 1) first. */
export function timeComparisons(minutes: number, max = 3) {
  return UNITS.map((u) => ({ u, count: minutes / u.minutes }))
    .filter((x) => x.count >= 1)
    .sort((a, b) => a.count - b.count)
    .slice(0, max)
    .map(({ u, count }) => {
      const n = count >= 10 ? Math.round(count).toLocaleString("en-US") : (Math.round(count * 10) / 10).toString();
      return { icon: u.icon, text: u.text(n), count };
    });
}

/** A day with more than 60 episodes or 24h of content can't be real viewing: it was logged in bulk (import or "mark all"). */
export function isBulkDay(episodes: number, minutes: number) {
  return episodes > 60 || minutes > 1440;
}

export interface RewatchEntry { key: string; tmdb_id: number; media_type: string; season_number: number | null; title: string; poster_path: string | null; times: number; minutes?: number; collection?: { id: number; name: string; poster_path: string | null } | null }

/** Merge movies of the same collection into one entry when every member was rewatched the same number of times; show seasons stay separate. */
export function groupRewatches(entries: RewatchEntry[], limit = 5) {
  const byCol = new Map<number, RewatchEntry[]>();
  const out: (RewatchEntry & { parts: number })[] = [];
  for (const e of entries) {
    if (e.media_type === "movie" && e.collection) {
      const l = byCol.get(e.collection.id) ?? []; l.push(e); byCol.set(e.collection.id, l);
    } else out.push({ ...e, parts: 1 });
  }
  for (const list of byCol.values()) {
    const first = list[0];
    const c = first?.collection;
    if (!first || !c) continue;
    if (list.length > 1 && list.every((x) => x.times === first.times)) {
      out.push({ ...first, key: `collection:${c.id}`, title: c.name.replace(/ Collection$/i, ""), poster_path: c.poster_path ?? first.poster_path, parts: list.length, minutes: list.reduce((total, item) => total + (item.minutes ?? 0), 0) });
    } else for (const x of list) out.push({ ...x, parts: 1 });
  }
  return out.sort((a, b) => b.times - a.times || b.parts - a.parts).slice(0, limit);
}
