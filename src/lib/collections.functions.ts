import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { collectionProgress, entryKey, filterByCategories, type CollectionEntry, type CollectionKind } from "@/lib/collections";

const kindSchema = z.enum(["tmdb_collection", "person", "curated"]);
const refSchema = z.object({ kind: kindSchema, ref: z.string().min(1).max(80) });

export interface CollectionSummary {
  kind: CollectionKind;
  ref: string;
  name: string;
  image_path: string | null;
  total: number;
  watched: number;
  next: CollectionEntry | null;
  upcomingCount: number;
}

export const getCollection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => refSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { resolveCollection, watchedKeys } = await import("@/lib/collections.server");
    const col = await resolveCollection(data.kind, data.ref, context.supabase);
    const { watched, inProgress } = await watchedKeys(context.supabase, context.userId, col.items);
    const { data: f } = await context.supabase
      .from("collection_follows").select("id, categories")
      .eq("user_id", context.userId).eq("kind", data.kind).eq("ref_id", data.ref).maybeSingle();
    const categories: string[] | null = f?.categories?.length ? f.categories : null;
    const progress = collectionProgress(filterByCategories(col.items, categories), watched);
    const items = [...col.items].sort((a, b) => (a.release_date ?? "9999").localeCompare(b.release_date ?? "9999"));
    return {
      ...col,
      items: items.map((i) => ({ ...i, watched: watched.has(entryKey(i)), watching: inProgress.has(entryKey(i)) })),
      progress: { total: progress.total, watched: progress.watched, next: progress.next, upcomingCount: progress.upcoming.length },
      following: !!f,
      categories,
    };
  });

export const setCollectionFollow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    refSchema.extend({ follow: z.boolean(), name: z.string().min(1).max(200), image_path: z.string().max(200).nullable() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    if (data.follow) {
      const { error } = await supabase.from("collection_follows").upsert(
        { user_id: userId, kind: data.kind, ref_id: data.ref, name: data.name, image_path: data.image_path, last_checked_at: new Date().toISOString() },
        { onConflict: "user_id,kind,ref_id", ignoreDuplicates: true },
      );
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from("collection_follows").delete()
        .eq("user_id", userId).eq("kind", data.kind).eq("ref_id", data.ref);
      if (error) throw new Error(error.message);
    }
    return { following: data.follow };
  });

export const setCollectionCategories = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => refSchema.extend({ categories: z.array(z.enum(["movie", "series", "extra"])).max(3) }).parse(d))
  .handler(async ({ data, context }) => {
    const cats = data.categories.length === 0 || data.categories.length === 3 ? null : data.categories;
    const { error } = await context.supabase.from("collection_follows").update({ categories: cats })
      .eq("user_id", context.userId).eq("kind", data.kind).eq("ref_id", data.ref);
    if (error) throw new Error(error.message);
    return { categories: cats };
  });

/** Followed collections with progress. Pass userId to view someone else's (RLS applies). */
export const getFollowedCollections = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid().optional() }).parse(d ?? {}))
  .handler(async ({ data, context }): Promise<CollectionSummary[]> => {
    const owner = data.userId ?? context.userId;
    const { data: rows, error } = await context.supabase
      .from("collection_follows").select("kind, ref_id, name, image_path, created_at, categories")
      .eq("user_id", owner).order("created_at", { ascending: false }).limit(24);
    if (error) throw new Error(error.message);
    const { resolveCollection, watchedKeys } = await import("@/lib/collections.server");
    const out = await Promise.all(
      (rows ?? []).map(async (r): Promise<CollectionSummary | null> => {
        try {
          const col = await resolveCollection(r.kind as CollectionKind, r.ref_id, context.supabase);
          const its = filterByCategories(col.items, r.categories);
          const { watched } = await watchedKeys(context.supabase, owner, its);
          const p = collectionProgress(its, watched);
          return {
            kind: r.kind as CollectionKind, ref: r.ref_id, name: r.name,
            image_path: r.image_path ?? col.image_path ?? col.items[0]?.poster_path ?? null,
            total: p.total, watched: p.watched, next: p.next, upcomingCount: p.upcoming.length,
          };
        } catch {
          return null;
        }
      }),
    );
    return out.filter((x): x is CollectionSummary => x !== null);
  });

export const getCuratedCollections = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("curated_collections").select("slug, name, description, accent").order("position");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const searchCollections = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ query: z.string().trim().min(2).max(80) }).parse(d))
  .handler(async ({ data }): Promise<{
    collections: { id: number; name: string; poster_path: string | null }[];
    people: { id: number; name: string; profile_path: string | null; department: string }[];
  }> => {
    const { tmdbFetch } = await import("@/lib/tmdb");
    const [cols, people] = await Promise.all([
      tmdbFetch(`/search/collection`, { query: data.query }).catch(() => ({ results: [] })),
      tmdbFetch(`/search/person`, { query: data.query }).catch(() => ({ results: [] })),
    ]);
    return {
      collections: (cols.results ?? []).slice(0, 8).map((c: any) => ({ id: c.id as number, name: c.name as string, poster_path: (c.poster_path ?? null) as string | null })),
      people: (people.results ?? []).slice(0, 8).map((p: any) => ({
        id: p.id as number, name: p.name as string, profile_path: (p.profile_path ?? null) as string | null,
        department: (p.known_for_department ?? "") as string,
      })),
    };
  });

/** Notifies about titles added to followed collections since the last check. */
export const syncCollectionNotifications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data: rows } = await supabase
      .from("collection_follows").select("id, kind, ref_id, name, last_checked_at, categories")
      .eq("user_id", userId).or(`last_checked_at.is.null,last_checked_at.lt.${dayAgo}`).limit(10);
    if (!rows?.length) return { created: 0 };
    const { resolveCollection } = await import("@/lib/collections.server");
    const pending: { user_id: string; type: string; title: string; body: string; link: string; dedupe_key: string }[] = [];
    const today = new Date().toISOString().slice(0, 10);
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    for (const r of rows) {
      try {
        const col = await resolveCollection(r.kind as CollectionKind, r.ref_id, supabase);
        for (const i of filterByCategories(col.items, r.categories)) {
          if (!i.release_date || i.release_date < weekAgo || i.release_date > today) continue;
          pending.push({
            user_id: userId, type: "new_release", title: `New in ${r.name}`,
            body: `${i.title} is out now`,
            link: i.media_type === "tv" ? `/serie/${i.id}` : `/movie/${i.id}`,
            dedupe_key: `collection:${i.media_type}:${i.id}`,
          });
        }
      } catch { /* skip */ }
      await supabase.from("collection_follows").update({ last_checked_at: new Date().toISOString() }).eq("id", r.id);
    }
    if (!pending.length) return { created: 0 };
    const { data: existing } = await supabase.from("notifications").select("dedupe_key")
      .eq("user_id", userId).in("dedupe_key", pending.map((p) => p.dedupe_key));
    const seen = new Set((existing ?? []).map((e) => e.dedupe_key));
    const toInsert = pending.filter((p) => !seen.has(p.dedupe_key) && (seen.add(p.dedupe_key), true));
    if (!toInsert.length) return { created: 0 };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("notifications").insert(toInsert);
    return { created: toInsert.length };
  });
