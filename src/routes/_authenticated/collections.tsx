import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Search, Layers } from "lucide-react";
import { Input } from "@/components/ui/input";
import { posterUrl, profileUrl } from "@/lib/tmdb";
import { getCuratedCollections, searchCollections } from "@/lib/collections.functions";
import { FollowedCollectionsRow } from "@/components/collections";

export const Route = createFileRoute("/_authenticated/collections")({
  component: CollectionsPage,
});

function CollectionsPage() {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data: curated = [] } = useQuery({ queryKey: ["curated-collections"], queryFn: () => getCuratedCollections(), staleTime: 3600_000 });
  const { data: results, isFetching } = useQuery({
    queryKey: ["collection-search", debounced],
    queryFn: () => searchCollections({ data: { query: debounced } }),
    enabled: debounced.length >= 2,
  });

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold tracking-tight">Collections</h1>
        <p className="text-sm text-muted-foreground">Follow a saga, a universe or a director and track what you've seen.</p>
      </header>

      <div className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a saga or a person (e.g. Lord of the Rings, Nolan)" className="pl-9" aria-label="Search collections" />
      </div>

      {debounced.length >= 2 && (
        <section className="space-y-5">
          {isFetching && !results && <div className="h-32 animate-pulse rounded-2xl bg-muted" />}
          {results && results.collections.length + results.people.length === 0 && (
            <p className="text-sm text-muted-foreground">No sagas or people found.</p>
          )}
          {!!results?.collections.length && (
            <div className="space-y-3">
              <h2 className="font-display text-lg font-semibold">Sagas</h2>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                {results.collections.map((c) => (
                  <Link key={c.id} to="/collection/$kind/$ref" params={{ kind: "tmdb_collection", ref: String(c.id) }} className="space-y-1.5">
                    <div className="aspect-[2/3] overflow-hidden rounded-xl bg-muted">
                      {c.poster_path ? <img decoding="async" src={posterUrl(c.poster_path) ?? ""} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center"><Layers className="h-5 w-5 text-muted-foreground" /></div>}
                    </div>
                    <p className="line-clamp-2 text-xs font-medium">{c.name}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
          {!!results?.people.length && (
            <div className="space-y-3">
              <h2 className="font-display text-lg font-semibold">People</h2>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                {results.people.map((p) => {
                  const img = profileUrl(p.profile_path, "w185");
                  return (
                    <Link key={p.id} to="/collection/$kind/$ref" params={{ kind: "person", ref: String(p.id) }} className="space-y-1.5 text-center">
                      <div className="mx-auto aspect-square w-full overflow-hidden rounded-full bg-muted">
                        {img && <img decoding="async" src={img} alt="" className="h-full w-full object-cover" />}
                      </div>
                      <p className="line-clamp-1 text-xs font-medium">{p.name}</p>
                      <p className="text-[11px] text-muted-foreground">{p.department}</p>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      <FollowedCollectionsRow title="Following" />

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">Universes</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {curated.map((c) => (
            <Link
              key={c.slug}
              to="/collection/$kind/$ref"
              params={{ kind: "curated", ref: c.slug }}
              className="relative overflow-hidden rounded-2xl border border-border bg-surface p-5 transition-colors hover:bg-card"
            >
              <span aria-hidden className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-30 blur-2xl" style={{ background: c.accent ?? "var(--primary)" }} />
              <p className="font-display text-lg font-bold">{c.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
