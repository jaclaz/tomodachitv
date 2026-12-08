import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bell, BellOff, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { posterUrl, profileUrl } from "@/lib/tmdb";
import {
  getFollowedCollections,
  setCollectionFollow,
  type CollectionSummary,
} from "@/lib/collections.functions";
import type { CollectionKind } from "@/lib/collections";

export function collectionImage(kind: CollectionKind, path: string | null) {
  if (!path) return null;
  return kind === "person" ? profileUrl(path, "w185") : posterUrl(path);
}

export function FollowCollectionButton(props: {
  kind: CollectionKind;
  ref_id: string;
  name: string;
  image_path: string | null;
  following: boolean;
  size?: "sm" | "default";
}) {
  const qc = useQueryClient();
  const fn = useServerFn(setCollectionFollow);
  const m = useMutation({
    mutationFn: (follow: boolean) =>
      fn({ data: { kind: props.kind, ref: props.ref_id, name: props.name, image_path: props.image_path, follow } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["collection", props.kind, props.ref_id] });
      qc.invalidateQueries({ queryKey: ["followed-collections"] });
      qc.invalidateQueries({ queryKey: ["collection-following"] });
    },
  });
  const on = m.isPending ? !props.following : props.following;
  return (
    <Button
      size={props.size ?? "default"}
      variant={on ? "secondary" : "default"}
      className="gap-2 rounded-full"
      disabled={m.isPending}
      onClick={() => m.mutate(!props.following)}
    >
      {on ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
      {on ? "Following" : "Follow"}
    </Button>
  );
}

export function CollectionCard({ c }: { c: CollectionSummary }) {
  const img = collectionImage(c.kind, c.image_path);
  const pct = c.total ? Math.round((c.watched / c.total) * 100) : 0;
  return (
    <Link
      to="/collection/$kind/$ref"
      params={{ kind: c.kind, ref: c.ref }}
      className="group flex w-64 shrink-0 gap-3 rounded-2xl border border-border bg-surface p-3 transition-colors hover:bg-card"
    >
      <div className={`h-24 w-16 shrink-0 overflow-hidden bg-muted ${c.kind === "person" ? "rounded-full self-center !h-16" : "rounded-lg"}`}>
        {img ? <img decoding="async" src={img} alt="" className="h-full w-full object-cover" /> : (
          <div className="flex h-full items-center justify-center"><Layers className="h-5 w-5 text-muted-foreground" /></div>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="truncate font-semibold text-foreground">{c.name}</p>
        <p className="text-xs text-muted-foreground">{c.watched} of {c.total} watched</p>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {c.next ? <>Next: <span className="text-foreground">{c.next.title}</span></> : c.total ? "All caught up" : "Nothing released yet"}
          {c.upcomingCount > 0 && <> · {c.upcomingCount} upcoming</>}
        </p>
      </div>
    </Link>
  );
}

export function FollowedCollectionsRow({ userId, title = "Your collections" }: { userId?: string; title?: string }) {
  const fn = useServerFn(getFollowedCollections);
  const { data = [], isLoading } = useQuery({
    queryKey: ["followed-collections", userId ?? "me"],
    queryFn: () => fn({ data: { userId } }),
    staleTime: 5 * 60_000,
  });
  if (!isLoading && data.length === 0) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-foreground">{title}</h2>
        {!userId && <Link to="/collections" className="text-sm text-primary hover:underline">See all</Link>}
      </div>
      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-[7.5rem] w-64 shrink-0 animate-pulse rounded-2xl bg-muted" />)
          : data.map((c) => <CollectionCard key={`${c.kind}-${c.ref}`} c={c} />)}
      </div>
    </section>
  );
}
