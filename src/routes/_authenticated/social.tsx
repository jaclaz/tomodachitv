import { useState } from "react";
import { getChatGroups, getFrequentFriends, hideThread, listMyThreads } from "@/lib/recommend.functions";
import { ChatGroupSettings } from "@/components/chat-group-settings";
import { groupConversations } from "@/lib/conversations";
import { ThreadChat, participantNames } from "@/components/recommendation-chat";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getFollowingActivity, searchUsers } from "@/lib/social.functions";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Film, MessageCircle, Trash2, Search, Tv, Users } from "lucide-react";
import { posterUrl } from "@/lib/tmdb";
import { episodeRanges, groupFollowingActivity } from "@/lib/activity-groups";

export const Route = createFileRoute("/_authenticated/social")({
  head: () => ({ meta: [
    { title: "Friends' activity · TomodachiTV" },
    { name: "description", content: "Find friends and see their recent movie and episode watches on TomodachiTV." },
    { property: "og:title", content: "Friends' activity · TomodachiTV" },
    { property: "og:description", content: "Keep up with what your friends are watching on TomodachiTV." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: TomodachiPage,
});

function TomodachiPage() {
  return (
    <div className="space-y-8">
      <div className="sm:pt-0">
        <h1 className="font-display text-2xl font-bold">Tomodachi</h1>
        <p className="text-sm text-muted-foreground">
          Find new people to follow and keep up with what your friends watch.
        </p>
      </div>

      <FindFriends />

      <FrequentFriends />

      <Recommendations />

      <ActivityFeed />
    </div>
  );
}

function FindFriends() {
  const [query, setQuery] = useState("");
  const { data: results = [], isFetching } = useQuery({
    queryKey: ["users", query],
    queryFn: () => searchUsers({ data: { query } }),
    enabled: query.trim().length >= 2,
  });

  const showResults = query.trim().length >= 2;

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-muted-foreground" />
        <h2 className="font-display text-base font-semibold">Find friends</h2>
      </div>
      <div className="relative max-w-lg">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by @username or display name..."
          className="border-border bg-background pl-10"
        />
      </div>

      {!showResults ? (
        <p className="text-xs text-muted-foreground">Type at least 2 characters to search.</p>
      ) : isFetching ? (
        <p className="text-sm text-muted-foreground">Searching...</p>
      ) : results.length === 0 ? (
        <p className="text-sm text-muted-foreground">No users found.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((u) => (
            <li key={u.id}>
              <Link
                to="/u/$username"
                params={{ username: u.username }}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:bg-card"
              >
                <Avatar className="h-10 w-10">
                  <AvatarImage src={u.avatar_url ?? undefined} />
                  <AvatarFallback>
                    {(u.display_name ?? u.username).slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground">
                    {u.display_name ?? u.username}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    @{u.username}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ActivityFeed() {
  const { data: activity, isLoading } = useQuery({
    queryKey: ["following-activity"],
    queryFn: () => getFollowingActivity(),
  });
  const groupedActivity = groupFollowingActivity(activity ?? []);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold">Recent activity</h2>
        <p className="text-xs text-muted-foreground">
          What the people you follow have been watching lately.
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : !activity || activity.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 font-semibold">Nothing to show yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Follow some friends to see their recent watches here.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {groupedActivity.map((a) => (
            <li key={a.id}>
              <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
              <Link
                to={a.kind === "episode" ? "/serie/$id" : "/movie/$id"}
                params={{ id: String(a.tmdb_id) }}
                aria-label={a.title}
                className="flex-shrink-0"
              >
                <div className="h-14 w-10 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                  {a.poster_path ? (
                    <img decoding="async"
                      src={posterUrl(a.poster_path)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
              </Link>
              <Link to="/u/$username" params={{ username: a.user.username }} aria-label={`@${a.user.username}`}>
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src={a.user.avatar_url ?? undefined} />
                  <AvatarFallback className="text-xs">
                    {(a.user.display_name ?? a.user.username).slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </Link>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm">
                    <Link to="/u/$username" params={{ username: a.user.username }} className="font-semibold text-foreground hover:text-primary hover:underline">
                      {a.user.display_name ?? a.user.username}
                    </Link>{" "}
                    <span className="text-muted-foreground">
                      watched {a.kind === "episode"
                        ? `${a.episode_numbers.length > 1 ? "episodes" : "episode"} ${episodeRanges(a.episode_numbers)} of`
                        : "the movie"}
                    </span>{" "}
                    <Link to={a.kind === "episode" ? "/serie/$id" : "/movie/$id"} params={{ id: String(a.tmdb_id) }} className="font-medium text-foreground hover:text-primary hover:underline">{a.title}</Link>
                    {a.kind === "episode" && (
                      <span className="text-muted-foreground">
                        {a.season_number !== undefined ? ` · Season ${a.season_number}` : ""}
                        {a.episode_numbers.length === 1 && a.episode_name ? ` — ${a.episode_name}` : ""}
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                    {a.kind === "episode" ? (
                      <Tv className="h-3 w-3" />
                    ) : (
                      <Film className="h-3 w-3" />
                    )}
                    {new Date(a.watched_at).toLocaleString()}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FrequentFriends() {
  const { data: friends = [] } = useQuery({
    queryKey: ["frequent-friends"],
    queryFn: () => getFrequentFriends(),
    staleTime: 5 * 60_000,
  });
  if (friends.length === 0) return null;
  return (
    <ul aria-label="Frequent friends" className="flex gap-3 overflow-x-auto pb-1">
      {friends.map((f) => (
        <li key={f.id} className="shrink-0">
          <Link
            to="/u/$username"
            params={{ username: f.username }}
            className="flex w-16 flex-col items-center gap-1 rounded-lg p-1 hover:bg-surface"
          >
            <Avatar className="h-12 w-12 overflow-hidden rounded-full ring-2 ring-border">
              <AvatarImage src={f.avatar_url ?? undefined} className="rounded-full object-cover" />
              <AvatarFallback className="rounded-full">{(f.display_name ?? f.username).slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span className="w-full truncate text-center text-[11px] text-muted-foreground">
              {f.display_name ?? f.username}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Recommendations() {
  const { data: threads = [], isLoading } = useQuery({
    queryKey: ["rec-threads", "mine"],
    queryFn: () => listMyThreads(),
  });
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<{ id: string; title: string; last: boolean } | null>(null);
  const qc = useQueryClient();
  const hide = useServerFn(hideThread);
  const hideMut = useMutation({
    mutationFn: (thread_id: string) => hide({ data: { thread_id } }),
    onSuccess: () => {
      setActiveThread(null);
      qc.invalidateQueries({ queryKey: ["rec-threads"] });
    },
  });
  const conversations = groupConversations(threads);
  const { data: groupInfo = [] } = useQuery({ queryKey: ["chat-groups"], queryFn: () => getChatGroups() });
  const me = threads[0]?.me ?? "";
  const fullKey = (key: string) => [...key.split(","), me].sort().join(",");
  const infoFor = (key: string) => groupInfo.find((g) => g.participant_key === fullKey(key));
  const titleFor = (c: { key: string; people: Parameters<typeof participantNames>[0] }) =>
    (c.people.length > 1 ? infoFor(c.key)?.name : null) ?? participantNames(c.people);
  const open = conversations.find((c) => c.key === openKey) ?? null;
  if (isLoading || conversations.length === 0) return null;
  const current = open ? (open.threads.find((t) => t.id === activeThread) ?? open.threads[0]) : null;

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-4 w-4 text-muted-foreground" />
        <h2 className="font-display text-lg font-semibold">Chats</h2>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-2">
        {conversations.map((c) => {
          const latest = c.threads[0];
          const first = c.people[0];
          const unread = c.threads.reduce((n, t) => n + t.unread, 0);
          return (
            <li key={c.key}>
              <button
                type="button"
                onClick={() => {
                  setOpenKey(c.key);
                  setActiveThread(null);
                }}
                className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-surface p-3 text-left transition-colors hover:bg-card"
              >
                <Avatar className="h-11 w-11 overflow-hidden rounded-full">
                  <AvatarImage src={(c.people.length === 1 ? first?.avatar_url : infoFor(c.key)?.avatar_url) ?? undefined} className="rounded-full object-cover" />
                  <AvatarFallback className="rounded-full">
                    {c.people.length > 1 ? <Users className="h-4 w-4" /> : (first?.display_name ?? first?.username ?? "?").slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{titleFor(c)}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {latest.title}
                    {latest.last_message ? ` · ${latest.last_message.body}` : ""}
                    {c.threads.length > 1 ? ` · ${c.threads.length} titles` : ""}
                  </p>
                </div>
                {unread > 0 ? (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">{unread}</span>
                ) : (
                  <span />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpenKey(null)}>
        <DialogContent className="inset-0 h-dvh max-w-none translate-x-0 translate-y-0 content-start overflow-y-auto rounded-none border-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] grid-rows-[auto_auto_auto_minmax(0,1fr)] data-[state=closed]:zoom-out-100 data-[state=open]:zoom-in-100 [&>button:last-child]:hidden sm:inset-auto sm:left-[50%] sm:top-[50%] sm:h-auto sm:max-h-[90dvh] sm:max-w-md sm:translate-x-[-50%] sm:translate-y-[-50%] sm:grid-rows-none sm:rounded-lg sm:border sm:p-6 sm:[&>button:last-child]:block">
          {open && current && (
            <>
              <DialogHeader className="text-left">
                <DialogTitle className="flex items-center gap-2 text-left">
                  <button
                    type="button"
                    onClick={() => setOpenKey(null)}
                    aria-label="Back to chats"
                    className="-ml-1 rounded-md p-1 hover:bg-surface sm:hidden"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  {open.people.length > 1 && (
                    <Avatar className="h-8 w-8 overflow-hidden rounded-full">
                      <AvatarImage src={infoFor(open.key)?.avatar_url ?? undefined} className="rounded-full object-cover" />
                      <AvatarFallback className="rounded-full"><Users className="h-4 w-4" /></AvatarFallback>
                    </Avatar>
                  )}
                  <span className="truncate">{titleFor(open)}</span>
                  {open.people.length > 1 && (
                    <ChatGroupSettings
                      key={open.key}
                      participantKey={fullKey(open.key)}
                      me={me}
                      currentName={infoFor(open.key)?.name ?? null}
                      fallbackName={participantNames(open.people)}
                    />
                  )}
                </DialogTitle>
                <DialogDescription>
                  {open.people.length > 1 ? `With ${participantNames(open.people)}` : "Titles you shared with each other"}
                </DialogDescription>
              </DialogHeader>
              <ul className="flex gap-3 overflow-x-auto px-1 pb-3 pt-1" aria-label="Shared titles">
                {open.threads.map((t) => {
                  const from = t.created_by === t.me ? "You" : (open.people.find((p) => p.id === t.created_by)?.display_name ?? "Them");
                  return (
                    <li key={t.id} className="shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveThread(t.id)}
                        aria-pressed={t.id === current.id}
                        className={
                          "relative flex w-20 flex-col items-center gap-1 rounded-lg p-1 text-center " +
                          (t.id === current.id
                            ? "bg-primary/10 ring-2 ring-inset ring-primary"
                            : "opacity-70 hover:bg-surface hover:opacity-100")
                        }
                      >
                        <div className="h-24 w-16 overflow-hidden rounded-md bg-muted">
                          {t.poster_path && <img decoding="async" src={posterUrl(t.poster_path)} alt="" loading="lazy" className="h-full w-full object-cover" />}
                        </div>
                        <span className="w-full truncate text-[11px] font-medium">{t.title}</span>
                        <span className="w-full truncate text-[10px] text-muted-foreground">from {from}</span>
                        {t.unread > 0 && (
                          <span className="absolute right-0 top-0 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{t.unread}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <Link
                  to={current.media_type === "movie" ? "/movie/$id" : "/serie/$id"}
                  params={{ id: String(current.tmdb_id) }}
                  className="truncate text-sm font-semibold hover:underline"
                >
                  {current.title} →
                </Link>
                <button
                  type="button"
                  title="Remove this title from the chat"
                  aria-label="Remove this title from the chat"
                  disabled={hideMut.isPending}
                  onClick={() => {
                    setConfirmRemove({ id: current.id, title: current.title, last: open.threads.length === 1 });
                  }}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-surface hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <ThreadChat key={current.id} thread={current} fullHeight />
            </>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!confirmRemove} onOpenChange={(o) => !o && setConfirmRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove "{confirmRemove?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              It disappears from your chats only. It comes back if someone writes a new message.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (!confirmRemove) return;
                if (confirmRemove.last) setOpenKey(null);
                hideMut.mutate(confirmRemove.id);
                setConfirmRemove(null);
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
