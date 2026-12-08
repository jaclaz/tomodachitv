import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowLeft, Check, ChevronDown, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExpandableText } from "@/components/expandable-text";
import { backdropUrl, posterUrl } from "@/lib/tmdb";
import { getCollection, setCollectionCategories } from "@/lib/collections.functions";
import { FollowCollectionButton, collectionImage } from "@/components/collections";
import { CATEGORY_LABELS, COLLECTION_CATEGORIES, type CollectionCategory, type CollectionKind } from "@/lib/collections";

const KINDS = ["tmdb_collection", "person", "curated"] as const;

export const Route = createFileRoute("/_authenticated/collection/$kind/$ref")({
  component: CollectionPage,
});

function CollectionPage() {
  const { kind: rawKind, ref } = Route.useParams();
  const kind = (KINDS as readonly string[]).includes(rawKind) ? (rawKind as CollectionKind) : null;
  const { data, isLoading, error } = useQuery({
    queryKey: ["collection", kind, ref],
    queryFn: () => getCollection({ data: { kind: kind!, ref } }),
    enabled: !!kind,
  });
  const [opened, setOpened] = useState<string[]>([]);
  const qc = useQueryClient();
  const setCats = useServerFn(setCollectionCategories);
  const catM = useMutation({
    mutationFn: (categories: CollectionCategory[]) => setCats({ data: { kind: kind!, ref, categories } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["collection", kind, ref] });
      qc.invalidateQueries({ queryKey: ["followed-collections"] });
    },
  });

  if (!kind || error) return <p className="text-muted-foreground">Collection not found.</p>;
  if (isLoading || !data)
    return (
      <div className="space-y-6">
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
        <div className="h-96 animate-pulse rounded-2xl bg-muted" />
      </div>
    );

  const today = new Date().toISOString().slice(0, 10);
  const img = collectionImage(kind, data.image_path);
  const bd = backdropUrl(data.backdrop_path);
  const present = COLLECTION_CATEGORIES.filter((c) => data.items.some((i) => i.category === c));
  const active: CollectionCategory[] = data.categories?.length ? (data.categories as CollectionCategory[]) : present;
  const groups = present.map((cat) => ({ cat, items: data.items.filter((i) => i.category === cat) }));
  const pct = data.progress.total ? Math.round((data.progress.watched / data.progress.total) * 100) : 0;

  return (
    <div className="space-y-8">
      <Button variant="ghost" asChild className="-ml-2 gap-2 text-muted-foreground">
        <Link to="/collections"><ArrowLeft className="h-4 w-4" />Collections</Link>
      </Button>

      <section className="relative overflow-hidden rounded-2xl border border-border bg-surface">
        {bd && <img decoding="async" src={bd} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />}
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-end sm:p-8">
          {img && (
            <img decoding="async" src={img} alt="" className={`w-28 shrink-0 object-cover shadow-lg ${kind === "person" ? "aspect-square rounded-full" : "aspect-[2/3] rounded-xl"}`} />
          )}
          <div className="min-w-0 flex-1 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">{data.subtitle}</p>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{data.name}</h1>
            <div className="max-w-md space-y-1.5">
              <p className="text-sm text-muted-foreground">
                {data.progress.watched} of {data.progress.total} watched
                {data.progress.upcomingCount > 0 && <> · {data.progress.upcomingCount} upcoming</>}
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
            {data.progress.next && (
              <p className="text-sm">
                Up next:{" "}
                <Link
                  to={data.progress.next.media_type === "tv" ? "/serie/$id" : "/movie/$id"}
                  params={{ id: String(data.progress.next.id) }}
                  className="font-semibold text-primary hover:underline"
                >
                  {data.progress.next.title}
                </Link>
              </p>
            )}
          </div>
          <FollowCollectionButton kind={kind} ref_id={ref} name={data.name} image_path={data.image_path ?? data.items[0]?.poster_path ?? null} following={data.following} />
        </div>
      </section>

      {data.overview && (
        <ExpandableText text={data.overview} lines={4} className="max-w-3xl text-sm leading-relaxed text-muted-foreground" />
      )}

      {data.following && present.length > 1 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">What you follow here</p>
          <div className="flex flex-wrap gap-2">
            {present.map((c) => {
              const on = active.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  disabled={catM.isPending || (on && active.length === 1)}
                  onClick={() => catM.mutate(on ? active.filter((x) => x !== c) : [...active, c])}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 ${on ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
                >
                  {on && <Check className="h-3.5 w-3.5" />}
                  {CATEGORY_LABELS[c]}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">Progress and notifications only count the parts you follow.</p>
        </div>
      )}

      {groups.map((group) => (
        <section key={group.cat} className="space-y-3">
          {(() => {
            const off = data.following && !active.includes(group.cat);
            const open = !off || opened.includes(group.cat);
            return (
              <>
          <button
            type="button"
            aria-expanded={open}
            disabled={!off}
            onClick={() => setOpened((o) => (o.includes(group.cat) ? o.filter((x) => x !== group.cat) : [...o, group.cat]))}
            className="flex items-center gap-2 text-left disabled:cursor-default"
          >
            <h2 className={`font-display text-lg font-semibold ${off ? "text-muted-foreground" : ""}`}>
              {CATEGORY_LABELS[group.cat]} <span className="text-sm font-normal text-muted-foreground">{group.items.length}</span>
            </h2>
            {off && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                Not followed · not counted
                <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
              </span>
            )}
          </button>
          {open && (
            <div className={off ? "opacity-50" : ""}>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
          {group.items.map((i) => {
            const p = posterUrl(i.poster_path);
            const upcoming = !i.release_date || i.release_date > today;
            return (
              <Link
                key={`${i.media_type}-${i.id}`}
                to={i.media_type === "tv" ? "/serie/$id" : "/movie/$id"}
                params={{ id: String(i.id) }}
                className="group space-y-1.5"
              >
                <div className={`relative aspect-[2/3] overflow-hidden rounded-xl bg-muted ${i.watched ? "" : upcoming ? "opacity-60" : ""}`}>
                  {p && <img decoding="async" loading="lazy" src={p} alt={i.title} className="h-full w-full object-cover transition-transform group-hover:scale-105" />}
                  {i.watched && (
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-primary p-1 text-primary-foreground"><Check className="h-3 w-3" /></span>
                  )}
                  {i.watching && !i.watched && (
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-background/80 p-1 text-primary backdrop-blur"><Eye className="h-3 w-3" /></span>
                  )}
                  {upcoming && (
                    <span className="absolute inset-x-1.5 bottom-1.5 rounded-md bg-background/85 px-1.5 py-0.5 text-center text-[10px] font-semibold uppercase tracking-wider backdrop-blur">
                      {i.release_date ? "Coming soon" : "Announced"}
                    </span>
                  )}
                </div>
                <p className="line-clamp-2 text-xs font-medium leading-tight">{i.title}</p>
                <p className="text-[11px] text-muted-foreground">
                  {i.release_date?.slice(0, 4) ?? "TBA"} · {i.media_type === "tv" ? "Series" : "Movie"}
                </p>
              </Link>
            );
          })}
        </div>
            </div>
          )}
              </>
            );
          })()}
        </section>
      ))}
    </div>
  );
}
