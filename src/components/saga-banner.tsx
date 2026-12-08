import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Layers } from "lucide-react";
import { posterUrl } from "@/lib/tmdb";
import { getCollection } from "@/lib/collections.functions";
import { FollowCollectionButton } from "@/components/collections";

export function SagaBanner({ collection }: { collection: { id: number; name: string; poster_path: string | null } }) {
  const ref = String(collection.id);
  const { data } = useQuery({
    queryKey: ["collection", "tmdb_collection", ref],
    queryFn: () => getCollection({ data: { kind: "tmdb_collection", ref } }),
  });
  const p = posterUrl(collection.poster_path);
  return (
    <section className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-surface p-3 sm:flex">
      <Link to="/collection/$kind/$ref" params={{ kind: "tmdb_collection", ref }} className="flex min-w-0 flex-1 items-center gap-3">
        <div className="h-16 w-11 shrink-0 overflow-hidden rounded-md bg-muted">
          {p ? <img decoding="async" src={p} alt="" className="h-full w-full object-cover" /> : <Layers className="m-auto mt-5 h-4 w-4 text-muted-foreground" />}
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Part of</p>
          <p className="truncate font-semibold">{collection.name}</p>
          {data && <p className="text-xs text-muted-foreground">{data.progress.watched} of {data.progress.total} watched</p>}
        </div>
      </Link>
      <FollowCollectionButton size="sm" kind="tmdb_collection" ref_id={ref} name={collection.name} image_path={collection.poster_path} following={data?.following ?? false} />
    </section>
  );
}

export function PersonFollow({ id, name, profile_path }: { id: number; name: string; profile_path: string | null }) {
  const ref = String(id);
  const { data } = useQuery({
    queryKey: ["collection", "person", ref],
    queryFn: () => getCollection({ data: { kind: "person", ref } }),
  });
  return (
    <div className="flex flex-wrap items-center gap-3">
      <FollowCollectionButton size="sm" kind="person" ref_id={ref} name={name} image_path={profile_path} following={data?.following ?? false} />
      <Link to="/collection/$kind/$ref" params={{ kind: "person", ref }} className="text-sm text-primary hover:underline">
        {data ? `${data.progress.watched} of ${data.progress.total} watched` : "Track filmography"}
      </Link>
    </div>
  );
}
