import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Search, Send, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import {
  createFriendGroup,
  deleteFriendGroup,
  getFriendsTitleStatus,
  getRecommendTargets,
  sendRecommendation,
} from "@/lib/recommend.functions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface Props {
  media_type: "movie" | "tv";
  tmdb_id: number;
  title: string;
  poster_path?: string | null;
}

export function RecommendButton(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="icon" aria-label="Recommend to friends" title="Recommend to friends" onClick={() => setOpen(true)}>
        <Send className="h-4 w-4" />
      </Button>
      {open && <RecommendDialog {...props} open={open} onOpenChange={setOpen} />}
    </>
  );
}

function RecommendDialog({
  media_type,
  tmdb_id,
  title,
  poster_path,
  open,
  onOpenChange,
}: Props & { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const fetchTargets = useServerFn(getRecommendTargets);
  const send = useServerFn(sendRecommendation);
  const createGroup = useServerFn(createFriendGroup);
  const removeGroup = useServerFn(deleteFriendGroup);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [groupName, setGroupName] = useState("");
  const [naming, setNaming] = useState(false);

  const { data, isLoading } = useQuery({ queryKey: ["recommend-targets"], queryFn: () => fetchTargets() });
  const friends = data?.friends ?? [];
  const fetchStatus = useServerFn(getFriendsTitleStatus);
  const { data: status = {} } = useQuery({
    queryKey: ["friends-title-status", media_type, tmdb_id, friends.length],
    queryFn: () => fetchStatus({ data: { media_type, tmdb_id, user_ids: friends.map((f) => f.id) } }),
    enabled: friends.length > 0,
  });
  const groups = data?.groups ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter((f) => f.username.toLowerCase().includes(q) || (f.display_name ?? "").toLowerCase().includes(q));
  }, [friends, query]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const groupSelected = (ids: string[]) => ids.length > 0 && ids.every((id) => selected.has(id));
  const toggleGroup = (ids: string[]) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (groupSelected(ids)) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.add(id));
      return next;
    });

  const sendMut = useMutation({
    mutationFn: () =>
      send({
        data: { media_type, tmdb_id, title, poster_path: poster_path ?? null, recipient_ids: [...selected], message: message.trim() || undefined },
      }),
    onSuccess: () => {
      toast.success(`Recommended to ${selected.size} ${selected.size === 1 ? "friend" : "friends"}`);
      qc.invalidateQueries({ queryKey: ["rec-threads"] });
      qc.invalidateQueries({ queryKey: ["frequent-friends"] });
      onOpenChange(false);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't send the recommendation"),
  });

  const groupMut = useMutation({
    mutationFn: () => createGroup({ data: { name: groupName.trim(), member_ids: [...selected] } }),
    onSuccess: () => {
      setGroupName("");
      setNaming(false);
      toast.success("Group saved");
      qc.invalidateQueries({ queryKey: ["recommend-targets"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't save the group"),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => removeGroup({ data: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recommend-targets"] }),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Recommend “{title}”</DialogTitle>
          <DialogDescription>Pick friends or a group. You'll get a chat to talk about it.</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading friends...</p>
        ) : friends.length === 0 ? (
          <p className="text-sm text-muted-foreground">Follow some friends first to recommend titles to them.</p>
        ) : (
          <div className="space-y-4">
            {groups.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Groups</p>
                <div className="flex flex-wrap gap-2">
                  {groups.map((g) => (
                    <span key={g.id} className="inline-flex items-center">
                      <Button
                        type="button"
                        size="sm"
                        variant={groupSelected(g.member_ids) ? "secondary" : "outline"}
                        onClick={() => toggleGroup(g.member_ids)}
                        className="rounded-r-none gap-1"
                      >
                        <Users className="h-3.5 w-3.5" />
                        {g.name} ({g.member_ids.length})
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`Delete group ${g.name}`}
                        onClick={() => delMut.mutate(g.id)}
                        className="rounded-l-none border-l-0 px-2"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search friends..." className="pl-10" />
            </div>

            <ul className="max-h-60 space-y-1 overflow-y-auto">
              {filtered.map((f) => {
                const on = selected.has(f.id);
                return (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => toggle(f.id)}
                      aria-pressed={on}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-surface",
                        on && "bg-surface",
                      )}
                    >
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarImage src={f.avatar_url ?? undefined} />
                        <AvatarFallback className="text-xs">{(f.display_name ?? f.username).slice(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{f.display_name ?? f.username}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          @{f.username}
                          {status[f.id] && (
                            <span className={cn("ml-1.5 font-medium", status[f.id] === "watched" ? "text-score" : "text-primary")}>
                              · {status[f.id] === "watched" ? "Already watched" : status[f.id] === "watching" ? "Watching" : "In their library"}
                            </span>
                          )}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                          on ? "border-primary bg-primary text-primary-foreground" : "border-border",
                        )}
                      >
                        {on && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {selected.size > 1 &&
              (naming ? (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (groupName.trim()) groupMut.mutate();
                  }}
                >
                  <Input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Group name" maxLength={60} autoFocus />
                  <Button type="submit" variant="secondary" disabled={!groupName.trim() || groupMut.isPending}>
                    Save
                  </Button>
                </form>
              ) : (
                <Button type="button" variant="ghost" size="sm" onClick={() => setNaming(true)} className="gap-1">
                  <Users className="h-3.5 w-3.5" /> Save these {selected.size} as a group
                </Button>
              ))}

            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a message (optional)"
              maxLength={2000}
              rows={2}
            />

            {[...selected].some((id) => status[id] === "watched") && (
              <p className="rounded-lg bg-surface p-2 text-xs text-muted-foreground">
                Heads up:{" "}
                {friends
                  .filter((f) => selected.has(f.id) && status[f.id] === "watched")
                  .map((f) => f.display_name ?? f.username)
                  .join(", ")}{" "}
                already watched this.
              </p>
            )}

            <Button className="w-full gap-2" disabled={selected.size === 0 || sendMut.isPending} onClick={() => sendMut.mutate()}>
              <Send className="h-4 w-4" />
              {selected.size === 0 ? "Pick someone" : `Send to ${selected.size}`}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
