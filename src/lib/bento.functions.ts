import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { TMDB_GENRES, isBulkDay, groupRewatches, type RewatchEntry } from "./bento";
import { bentoYears, latestBentoYear } from "./bento-calendar";

export interface BentoTitle { tmdb_id: number; title: string; poster_path: string | null; backdrop_path: string | null; count: number; minutes: number }
export interface BentoData {
  year: number;
  years: number[];
  totalMinutes: number;
  episodes: number;
  movies: number;
  showsCount: number;
  topShows: BentoTitle[];
  topMovies: BentoTitle[];
  topGenres: { name: string; minutes: number; titles: number }[];
  topMonth: { month: number; minutes: number } | null;
  topDay: { date: string; minutes: number; episodes: number } | null;
  excludedBulk: number;
  activity: { date: string; minutes: number }[];
  rewatches: { count: number; minutes: number; top: { key: string; tmdb_id: number; media_type: string; season_number: number | null; title: string; poster_path: string | null; times: number; minutes: number; parts: number }[] };
}


export const getBento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ year: z.number().int().min(2026).max(2100) }).parse(d))
  .handler(async ({ context, data }): Promise<BentoData> => {
    if (data.year > latestBentoYear()) throw new Error("This Bento edition is available on January 1 after the viewing year.");
    const sb = context.supabase;
    const uid = context.userId;
    const from = `${data.year}-01-01T00:00:00Z`;
    const to = `${data.year + 1}-01-01T00:00:00Z`;

    const pageAll = async <T,>(table: "watched_episodes" | "watched_movies", cols: string) => {
      const out: T[] = [];
      for (let p = 0; p < 30; p++) {
        const { data: rows, error } = await sb.from(table).select(cols).eq("user_id", uid)
          .gte("watched_at", from).lt("watched_at", to).range(p * 1000, p * 1000 + 999);
        if (error) throw new Error("Could not load your history");
        out.push(...((rows ?? []) as T[]));
        if (!rows || rows.length < 1000) break;
      }
      return out;
    };

    type Ep = { tmdb_id: number; runtime_minutes: number | null; watched_at: string };
    type Mv = { tmdb_id: number; title: string | null; runtime_minutes: number | null; watched_at: string };
    const [epsRaw, mvsRaw, firstEp, firstMv] = await Promise.all([
      pageAll<Ep>("watched_episodes", "tmdb_id, runtime_minutes, watched_at"),
      pageAll<Mv>("watched_movies", "tmdb_id, title, runtime_minutes, watched_at"),
      sb.from("watched_episodes").select("watched_at").eq("user_id", uid).order("watched_at").limit(1),
      sb.from("watched_movies").select("watched_at").eq("user_id", uid).order("watched_at").limit(1),
    ]);

    const dayStats = new Map<string, { n: number; m: number }>();
    for (const e of [...epsRaw, ...mvsRaw]) {
      const k = e.watched_at.slice(0, 10); const v = dayStats.get(k) ?? { n: 0, m: 0 }; v.n++; v.m += e.runtime_minutes ?? 0; dayStats.set(k, v);
    }
    const bulk = new Set([...dayStats].filter(([, v]) => isBulkDay(v.n, v.m)).map(([k]) => k));
    const eps = epsRaw.filter((e) => !bulk.has(e.watched_at.slice(0, 10)));
    const mvs = mvsRaw.filter((e) => !bulk.has(e.watched_at.slice(0, 10)));
    const excludedBulk = epsRaw.length + mvsRaw.length - eps.length - mvs.length;

    const { data: rw } = await sb.from("rewatches").select("media_type, tmdb_id, season_number, title, poster_path, minutes")
      .eq("user_id", uid).gte("created_at", from).lt("created_at", to).limit(2000);
    const rwMap = new Map<string, RewatchEntry>();
    let rwMinutes = 0;
    for (const r of rw ?? []) {
      rwMinutes += r.minutes ?? 0;
      const season = r.media_type === "tv" ? r.season_number : null;
      const k = `${r.media_type}:${r.tmdb_id}:${season ?? ""}`;
      const v = rwMap.get(k) ?? { key: k, tmdb_id: r.tmdb_id, media_type: r.media_type, season_number: season, title: (r.title ?? "Untitled") + (season ? ` · Season ${season}` : ""), poster_path: r.poster_path, times: 0, minutes: 0 };
      v.times++; v.minutes = (v.minutes ?? 0) + (r.minutes ?? 0); rwMap.set(k, v);
    }
    const movieIds = [...new Set([...rwMap.values()].filter((e) => e.media_type === "movie").map((e) => e.tmdb_id))].slice(0, 40);
    const key = process.env.TMDB_API_KEY;
    const cols = new Map<number, RewatchEntry["collection"]>();
    if (key) await Promise.all(movieIds.map(async (id) => {
      try {
        const res = await fetch(`https://api.themoviedb.org/3/movie/${id}?api_key=${key}`);
        if (!res.ok) return;
        const j = (await res.json()) as { belongs_to_collection?: { id: number; name: string; poster_path: string | null } | null };
        cols.set(id, j.belongs_to_collection ?? null);
      } catch { /* ignore */ }
    }));
    for (const e of rwMap.values()) if (e.media_type === "movie") e.collection = cols.get(e.tmdb_id) ?? null;
    const rewatches = { count: rw?.length ?? 0, minutes: rwMinutes, top: groupRewatches([...rwMap.values()], 40).map(({ collection: _c, ...x }) => ({ ...x, minutes: x.minutes ?? 0 })) };

    const nowY = new Date().getUTCFullYear();
    const firsts = [firstEp.data?.[0]?.watched_at, firstMv.data?.[0]?.watched_at].filter(Boolean) as string[];
    const minY = firsts.length ? Math.min(...firsts.map((d) => new Date(d).getUTCFullYear())) : nowY;
    const years: number[] = [];
    for (let y = nowY; y >= Math.max(minY, nowY - 15); y--) years.push(y);

    const show = new Map<number, { count: number; minutes: number }>();
    const movie = new Map<number, { count: number; minutes: number; title: string | null }>();
    const months = new Array(12).fill(0) as number[];
    const days = new Map<string, { minutes: number; episodes: number }>();
    let total = 0;
    for (const e of eps) {
      const m = e.runtime_minutes ?? 0; total += m;
      const s = show.get(e.tmdb_id) ?? { count: 0, minutes: 0 }; s.count++; s.minutes += m; show.set(e.tmdb_id, s);
      const d = new Date(e.watched_at); months[d.getUTCMonth()] += m;
      const k = e.watched_at.slice(0, 10); const dd = days.get(k) ?? { minutes: 0, episodes: 0 }; dd.minutes += m; dd.episodes++; days.set(k, dd);
    }
    for (const v of mvs) {
      const m = v.runtime_minutes ?? 0; total += m;
      const s = movie.get(v.tmdb_id) ?? { count: 0, minutes: 0, title: v.title }; s.count++; s.minutes += m; movie.set(v.tmdb_id, s);
      const d = new Date(v.watched_at); months[d.getUTCMonth()] += m;
      const k = v.watched_at.slice(0, 10); const dd = days.get(k) ?? { minutes: 0, episodes: 0 }; dd.minutes += m; days.set(k, dd);
    }

    const topShowIds = [...show.entries()].sort((a, b) => b[1].minutes - a[1].minutes || b[1].count - a[1].count).slice(0, 10);
    const topMovieIds = [...movie.entries()].sort((a, b) => b[1].count - a[1].count || b[1].minutes - a[1].minutes).slice(0, 10);

    // metadata for genres + posters
    type Meta = { media_type: string; tmdb_id: number; title: string | null; poster_path: string | null; backdrop_path: string | null; genre_ids: number[] };
    const meta = new Map<string, Meta>();
    const fetchMeta = async (type: "tv" | "movie", ids: number[]) => {
      for (let i = 0; i < ids.length; i += 200) {
        const { data: rows } = await sb.from("media_cache").select("media_type, tmdb_id, title, poster_path, backdrop_path, genre_ids")
          .eq("media_type", type).in("tmdb_id", ids.slice(i, i + 200));
        for (const r of (rows ?? []) as Meta[]) meta.set(`${type}:${r.tmdb_id}`, r);
      }
    };
    await Promise.all([fetchMeta("tv", [...show.keys()]), fetchMeta("movie", [...movie.keys()])]);

    // fallback show names from watchlist
    const missing = topShowIds.filter(([id]) => !meta.get(`tv:${id}`)?.title).map(([id]) => id);
    const wlNames = new Map<number, { name: string; poster: string | null; backdrop: string | null }>();
    if (missing.length) {
      const { data: wl } = await sb.from("watchlist").select("tmdb_id, series_name, poster_path, backdrop_path").eq("user_id", uid).in("tmdb_id", missing);
      for (const w of wl ?? []) wlNames.set(w.tmdb_id, { name: w.series_name, poster: w.poster_path, backdrop: w.backdrop_path });
    }

    const genre = new Map<string, number>();
    const genreTitles = new Map<string, number>();
    const addGenres = (type: string, id: number, minutes: number) => {
      for (const g of meta.get(`${type}:${id}`)?.genre_ids ?? []) {
        const n = TMDB_GENRES[g]; if (n) { genre.set(n, (genre.get(n) ?? 0) + minutes); genreTitles.set(n, (genreTitles.get(n) ?? 0) + 1); }
      }
    };
    show.forEach((v, id) => addGenres("tv", id, v.minutes));
    movie.forEach((v, id) => addGenres("movie", id, v.minutes));

    const mk = (type: "tv" | "movie", id: number, v: { count: number; minutes: number; title?: string | null }): BentoTitle => {
      const m = meta.get(`${type}:${id}`); const w = wlNames.get(id);
      return { tmdb_id: id, title: m?.title ?? w?.name ?? v.title ?? "Untitled", poster_path: m?.poster_path ?? w?.poster ?? null, backdrop_path: m?.backdrop_path ?? w?.backdrop ?? null, count: v.count, minutes: v.minutes };
    };

    const maxMonth = Math.max(...months);
    const topDayE = [...days.entries()].sort((a, b) => b[1].minutes - a[1].minutes)[0];
    return {
      year: data.year, years: bentoYears(years), totalMinutes: total, episodes: eps.length, movies: mvs.length, showsCount: show.size,
      topShows: topShowIds.map(([id, v]) => mk("tv", id, v)),
      topMovies: topMovieIds.map(([id, v]) => mk("movie", id, v)),
      topGenres: [...genre.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([name, minutes]) => ({ name, minutes, titles: genreTitles.get(name) ?? 0 })),
      topMonth: maxMonth > 0 ? { month: months.indexOf(maxMonth), minutes: maxMonth } : null,
      excludedBulk, rewatches,
      activity: [...days].map(([date, day]) => ({ date, minutes: day.minutes })),
      topDay: topDayE ? { date: topDayE[0], ...topDayE[1] } : null,
    };
  });
