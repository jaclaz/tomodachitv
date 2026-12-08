import { tmdbFetch, mapMovie, mapTv, type RawMovie, type RawTv } from "@/lib/tmdb";
import { categorize, marvelMovieCategory, type CollectionEntry, type CollectionKind } from "@/lib/collections";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface ResolvedCollection {
  kind: CollectionKind;
  ref: string;
  name: string;
  overview: string;
  image_path: string | null;
  backdrop_path: string | null;
  subtitle: string | null;
  items: CollectionEntry[];
}

const toEntry = (m: { id: number; media_type: "movie" | "tv"; title: string; poster_path: string | null; release_date: string | null }, genre_ids?: number[]): CollectionEntry => ({
  id: m.id, media_type: m.media_type, title: m.title, poster_path: m.poster_path, release_date: m.release_date,
  category: categorize(m.media_type, genre_ids, m.title),
});

// Talk shows, news, reality: noise in a person's filmography.
const NOISE_GENRES = new Set([10767, 10763, 10764]);

function dedupe(items: CollectionEntry[]) {
  const seen = new Set<string>();
  return items.filter((i) => {
    const k = `${i.media_type}:${i.id}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export async function resolveCollection(
  kind: CollectionKind,
  ref: string,
  supabase: SupabaseClient<any>,
): Promise<ResolvedCollection> {
  if (kind === "tmdb_collection") {
    const raw = await tmdbFetch(`/collection/${Number(ref)}`);
    return {
      kind, ref, name: raw.name, overview: raw.overview ?? "",
      image_path: raw.poster_path ?? null, backdrop_path: raw.backdrop_path ?? null,
      subtitle: "Saga",
      items: dedupe((raw.parts ?? []).map((p: RawMovie & { genre_ids?: number[] }) => toEntry(mapMovie(p), p.genre_ids))),
    };
  }
  if (kind === "person") {
    const [p, credits] = await Promise.all([
      tmdbFetch(`/person/${Number(ref)}`),
      tmdbFetch(`/person/${Number(ref)}/combined_credits`),
    ]);
    const directing = p.known_for_department === "Directing" || p.known_for_department === "Writing";
    type C = (RawMovie & RawTv) & { media_type: "movie" | "tv"; job?: string; genre_ids?: number[]; episode_count?: number };
    const pool: C[] = directing
      ? (credits.crew ?? []).filter((c: C) => (p.known_for_department === "Directing" ? c.job === "Director" : c.job === "Screenplay" || c.job === "Writer" || c.job === "Creator"))
      : (credits.cast ?? []).filter((c: C) => c.media_type === "movie" || (c.episode_count ?? 0) >= 3);
    const items = pool
      .filter((c) => !(c.genre_ids ?? []).some((g) => NOISE_GENRES.has(g)))
      .map((c) => toEntry(c.media_type === "tv" ? mapTv(c) : mapMovie(c), c.genre_ids));
    return {
      kind, ref, name: p.name, overview: p.biography ?? "",
      image_path: p.profile_path ?? null, backdrop_path: null,
      subtitle: p.known_for_department === "Directing" ? "Director" : p.known_for_department === "Writing" ? "Writer" : "Actor",
      items: dedupe(items),
    };
  }
  const { data: cur } = await supabase.from("curated_collections").select("*").eq("slug", ref).maybeSingle();
  if (!cur) throw new Error("Collection not found");
  const companies: number[] = cur.company_ids ?? [];
  let filter: Record<string, string> | null = null;
  if (companies.length) filter = { with_companies: companies.join("|") };
  else if (cur.keyword_query) {
    const kw = await tmdbFetch(`/search/keyword`, { query: cur.keyword_query });
    const match = (kw.results ?? []).find((k: { name: string }) => k.name.toLowerCase() === cur.keyword_query.toLowerCase()) ?? kw.results?.[0];
    if (match) filter = { with_keywords: String(match.id) };
  }
  const items: CollectionEntry[] = [];
  let backdrop: string | null = null;
  if (filter) {
    const pages = await Promise.all(
      (["movie", "tv"] as const).flatMap((t) =>
        [1, 2, 3, 4].map((page) =>
          tmdbFetch(`/discover/${t}`, { ...filter, sort_by: "popularity.desc", page: String(page) })
            .then((r) => ({ t, results: r.results ?? [] }))
            .catch(() => ({ t, results: [] })),
        ),
      ),
    );
    for (const pg of pages)
      for (const r of pg.results) {
        const e = pg.t === "tv" ? mapTv(r) : mapMovie(r);
        if (!backdrop && e.backdrop_path) backdrop = e.backdrop_path;
        items.push(toEntry(e, r.genre_ids));
      }
  }
  const resolvedItems = dedupe(items);
  if (ref === "mcu") {
    const today = new Date().toISOString().slice(0, 10);
    const candidates = resolvedItems.filter((i) => i.category === "movie" && i.release_date && i.release_date <= today);
    // Discover omits runtime and can mislabel TV specials as theatrical films.
    // At most 80 movie results; fetch their actual details in six-slot batches.
    for (let offset = 0; offset < candidates.length; offset += 6) {
      await Promise.all(candidates.slice(offset, offset + 6).map(async (entry) => {
        const details = await tmdbFetch(`/movie/${entry.id}`, { append_to_response: "release_dates" });
        const releases: { release_dates?: { type: number }[] }[] = details.release_dates?.results ?? [];
        const theatrical = releases.some((country) => (country.release_dates ?? []).some((r) => r.type === 2 || r.type === 3));
        entry.category = marvelMovieCategory(entry, details.runtime ?? null, theatrical, today);
      }));
    }
  }
  return {
    kind, ref, name: cur.name, overview: cur.description ?? "",
    image_path: null, backdrop_path: backdrop, subtitle: "Universe",
    items: resolvedItems,
  };
}

/** Keys ("movie:1", "tv:2") the user has fully watched. TV counts as watched once marked completed. */
export async function watchedKeys(supabase: SupabaseClient<any>, userId: string, items: CollectionEntry[]) {
  const movieIds = items.filter((i) => i.media_type === "movie").map((i) => i.id);
  const tvIds = items.filter((i) => i.media_type === "tv").map((i) => i.id);
  const out = new Set<string>();
  const inProgress = new Set<string>();
  if (movieIds.length) {
    const { data } = await supabase.from("watched_movies").select("tmdb_id").eq("user_id", userId).in("tmdb_id", movieIds);
    for (const r of data ?? []) out.add(`movie:${r.tmdb_id}`);
  }
  if (tvIds.length) {
    const { data } = await supabase.from("watchlist").select("tmdb_id,status").eq("user_id", userId).eq("media_type", "tv").in("tmdb_id", tvIds);
    for (const r of data ?? []) {
      if (r.status === "completed") out.add(`tv:${r.tmdb_id}`);
      else if (r.status === "watching") inProgress.add(`tv:${r.tmdb_id}`);
    }
  }
  return { watched: out, inProgress };
}
