import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getSeasonDetails,
  posterUrl,
  type Episode,
  type SeriesDetails,
} from "@/lib/tmdb";
import {
  getWatchedEpisodes,
  markEpisodeWatched,
  markEpisodesBulk,
  unmarkEpisodeWatched,
} from "@/lib/watched.functions";
import { addToWatchlist } from "@/lib/watchlist.functions";
import { celebrate } from "@/lib/celebrate";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, ChevronLeft, ChevronRight, Clock, CheckCheck } from "lucide-react";
import { TrailerButton } from "@/components/trailer-button";

interface EpisodeListProps {
  series: SeriesDetails;
}

function getReleaseCountdown(airDate: string | undefined | null): string | null {
  if (!airDate) return null;
  const air = new Date(airDate + "T00:00:00");
  if (isNaN(air.getTime())) return null;
  const now = new Date();
  const diffMs = air.getTime() - now.getTime();
  if (diffMs <= 0) return null;
  const day = 24 * 60 * 60 * 1000;
  const days = Math.ceil(diffMs / day);
  if (days < 1) {
    const hours = Math.max(1, Math.ceil(diffMs / (60 * 60 * 1000)));
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  if (days < 30) return `${days} day${days === 1 ? "" : "s"}`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"}`;
  const years = Math.round(days / 365);
  return `${years} year${years === 1 ? "" : "s"}`;
}

function isReleased(ep: Episode): boolean {
  return getReleaseCountdown(ep.air_date) === null;
}

const skipPromptKey = (tmdbId: number) => `skip-prev-prompt-${tmdbId}`;

export function EpisodeList({ series }: EpisodeListProps) {
  const [activeSeason, setActiveSeason] = useState(() => {
    const first = series.seasons.find((s) => s.season_number > 0);
    return first?.season_number ?? 1;
  });

  const tmdbId = series.id;
  const queryClient = useQueryClient();

  // Re-render every minute so countdowns tick down and released episodes
  // swap from label to checkbox without a page refresh.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const runtimeFallback =
    series.episode_run_time && series.episode_run_time.length > 0
      ? series.episode_run_time[0]
      : null;

  const { data: seasonDetails, isLoading } = useQuery({
    queryKey: ["season", tmdbId, activeSeason],
    queryFn: () => getSeasonDetails({ data: { id: tmdbId, season: activeSeason } }),
    enabled: !!activeSeason,
  });

  const { data: watched = [] } = useQuery({
    queryKey: ["watched", tmdbId],
    queryFn: () => getWatchedEpisodes({ data: { tmdb_id: tmdbId } }),
  });

  // Open on the season the user is currently watching: the season containing
  // the next unwatched episode after their most recently watched one.
  const seasonTouched = useRef(false);
  useEffect(() => {
    if (seasonTouched.current || watched.length === 0) return;
    const watchedSet = new Set(
      watched.map((w) => `${w.season_number}-${w.episode_number}`),
    );
    const latest = watched.reduce((a, b) => (b.watched_at > a.watched_at ? b : a));
    let s = latest.season_number;
    let e = latest.episode_number;
    const nextNumberedSeason = (from: number) =>
      series.seasons
        .filter((x) => x.season_number > from && x.season_number > 0)
        .sort((a, b) => a.season_number - b.season_number)[0];
    for (let guard = 0; guard < 1000; guard++) {
      const seasonInfo = series.seasons.find((x) => x.season_number === s);
      const count = seasonInfo?.episode_count ?? 0;
      e += 1;
      if ((count && e > count) || (!count && e > 100)) {
        const next = nextNumberedSeason(s);
        if (!next) break;
        s = next.season_number;
        e = 0;
        continue;
      }
      if (!watchedSet.has(`${s}-${e}`)) break;
    }
    if (series.seasons.some((x) => x.season_number === s) && s !== activeSeason) {
      setActiveSeason(s);
    }
  }, [watched, series.seasons, activeSeason]);

  const invalidateWatched = () => {
    queryClient.invalidateQueries({ queryKey: ["watched", tmdbId] });
    queryClient.invalidateQueries({ queryKey: ["stats"] });
    queryClient.invalidateQueries({ queryKey: ["watchlist"] });
    queryClient.invalidateQueries({ queryKey: ["watched-library"] });
    queryClient.invalidateQueries({ queryKey: ["currently-watching"] });
  };

  // Shortcut: marking an episode also puts the show in the library
  const ensureInLibrary = async () => {
    try {
      await addToWatchlist({
        data: {
          tmdb_id: series.id,
          media_type: "tv",
          series_name: series.title,
          poster_path: series.poster_path,
          backdrop_path: series.backdrop_path,
          first_air_date: series.release_date,
          vote_average: series.vote_average,
          status: "watching",
        },
      });
    } catch {
      // best-effort
    }
  };

  // Confetti when a mark completes a season (or the whole series).
  const celebrateIfFinished = (
    marked: { season_number: number; episode_number: number }[],
  ) => {
    const now = new Set(watchedSet);
    for (const m of marked) now.add(`${m.season_number}-${m.episode_number}`);
    const realSeasons = series.seasons.filter((s) => s.season_number > 0);
    const totalEpisodes = realSeasons.reduce((n, s) => n + (s.episode_count ?? 0), 0);
    const watchedReal = [...now].filter((k) => !k.startsWith("0-")).length;
    const wasSeriesDone = totalEpisodes > 0 && watchedSet.size >= totalEpisodes;
    if (totalEpisodes > 0 && watchedReal >= totalEpisodes && !wasSeriesDone) {
      void celebrate("series");
      return;
    }
    const seasonsTouched = new Set(marked.map((m) => m.season_number));
    for (const sn of seasonsTouched) {
      if (sn <= 0) continue;
      const info = realSeasons.find((s) => s.season_number === sn);
      const eps =
        seasonDetails && seasonDetails.season_number === sn
          ? seasonDetails.episodes.filter(isReleased).map((e) => e.episode_number)
          : info
            ? Array.from({ length: info.episode_count ?? 0 }, (_, i) => i + 1)
            : [];
      if (!eps.length) continue;
      const doneNow = eps.every((e) => now.has(`${sn}-${e}`));
      const doneBefore = eps.every((e) => watchedSet.has(`${sn}-${e}`));
      if (doneNow && !doneBefore) {
        void celebrate("season");
        return;
      }
    }
  };

  const markMutation = useMutation({
    mutationFn: async (vars: {
      tmdb_id: number;
      season_number: number;
      episode_number: number;
      episode_name?: string;
      runtime_minutes?: number | null;
    }) => {
      await ensureInLibrary();
      return markEpisodeWatched({ data: vars });
    },
    onSuccess: (_d, vars) => {
      celebrateIfFinished([vars]);
      return invalidateWatched();
    },
  });

  const bulkMutation = useMutation({
    mutationFn: async (vars: {
      tmdb_id: number;
      episodes: {
        season_number: number;
        episode_number: number;
        episode_name?: string;
        runtime_minutes?: number | null;
      }[];
    }) => {
      await ensureInLibrary();
      return markEpisodesBulk({ data: vars });
    },
    onSuccess: (_d, vars) => {
      celebrateIfFinished(vars.episodes);
      return invalidateWatched();
    },
  });

  const unmarkMutation = useMutation({
    mutationFn: (vars: {
      tmdb_id: number;
      season_number: number;
      episode_number: number;
    }) => unmarkEpisodeWatched({ data: vars }),
    onSuccess: invalidateWatched,
  });

  const watchedSet = useMemo(
    () => new Set(watched.map((w) => `${w.season_number}-${w.episode_number}`)),
    [watched]
  );

  const isWatched = (ep: Episode) =>
    watchedSet.has(`${ep.season_number}-${ep.episode_number}`);

  // Bulk-mark prompt state
  const [pendingPrompt, setPendingPrompt] = useState<{
    trigger: Episode;
    previous: Episode[];
  } | null>(null);

  const toEpisodePayload = (ep: Episode) => ({
    season_number: ep.season_number,
    episode_number: ep.episode_number,
    episode_name: ep.name,
    runtime_minutes: ep.runtime ?? runtimeFallback,
  });

  const toggleEpisode = (ep: Episode) => {
    if (isWatched(ep)) {
      unmarkMutation.mutate({
        tmdb_id: tmdbId,
        season_number: ep.season_number,
        episode_number: ep.episode_number,
      });
      return;
    }

    // Find previous released & unwatched episodes in this season, up to this ep
    const episodes = seasonDetails?.episodes ?? [];
    const previous = episodes.filter(
      (e) =>
        e.episode_number < ep.episode_number &&
        isReleased(e) &&
        !isWatched(e)
    );

    const skip =
      typeof window !== "undefined" &&
      window.localStorage.getItem(skipPromptKey(tmdbId)) === "1";

    if (previous.length > 0 && !skip) {
      setPendingPrompt({ trigger: ep, previous });
      return;
    }

    markMutation.mutate({ tmdb_id: tmdbId, ...toEpisodePayload(ep) });
  };

  const confirmMarkPrevious = () => {
    if (!pendingPrompt) return;
    bulkMutation.mutate({
      tmdb_id: tmdbId,
      episodes: [
        ...pendingPrompt.previous.map(toEpisodePayload),
        toEpisodePayload(pendingPrompt.trigger),
      ],
    });
    setPendingPrompt(null);
  };

  const markOnlyThis = () => {
    if (!pendingPrompt) return;
    markMutation.mutate({
      tmdb_id: tmdbId,
      ...toEpisodePayload(pendingPrompt.trigger),
    });
    setPendingPrompt(null);
  };

  const neverAskAgain = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(skipPromptKey(tmdbId), "1");
    }
    markOnlyThis();
  };

  const markWholeSeason = () => {
    const episodes = seasonDetails?.episodes ?? [];
    const toMark = episodes.filter((e) => isReleased(e) && !isWatched(e));
    if (!toMark.length) return;
    bulkMutation.mutate({
      tmdb_id: tmdbId,
      episodes: toMark.map(toEpisodePayload),
    });
  };

  // "Mark all seasons" flow: fetch every season, count released unwatched
  // episodes, ask for confirmation, then bulk-mark.
  const [confirmAll, setConfirmAll] = useState<{
    episodes: ReturnType<typeof toEpisodePayload>[];
  } | null>(null);

  const allSeasonsMutation = useMutation({
    mutationFn: async () => {
      const all: ReturnType<typeof toEpisodePayload>[] = [];
      for (const s of series.seasons.filter((sn) => sn.season_number > 0)) {
        const details = await getSeasonDetails({
          data: { id: tmdbId, season: s.season_number },
        });
        for (const ep of details.episodes ?? []) {
          if (isReleased(ep) && !isWatched(ep)) all.push(toEpisodePayload(ep));
        }
      }
      return all;
    },
    onSuccess: (episodes) => {
      if (episodes.length > 0) setConfirmAll({ episodes });
    },
  });

  const confirmMarkAllSeasons = () => {
    if (!confirmAll) return;
    bulkMutation.mutate({ tmdb_id: tmdbId, episodes: confirmAll.episodes });
    setConfirmAll(null);
  };

  const seasons = series.seasons.filter((s) => s.season_number > 0);

  const currentEpisodes = seasonDetails?.episodes ?? [];
  const releasedInSeason = currentEpisodes.filter(isReleased);
  const allSeasonWatched =
    releasedInSeason.length > 0 && releasedInSeason.every(isWatched);

  const tabsListRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState({ left: false, right: false });

  const updateScroll = () => {
    const el = tabsListRef.current;
    if (!el) return;
    setCanScroll({
      left: el.scrollLeft > 0,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  };

  useEffect(() => {
    const el = tabsListRef.current;
    if (!el) return;
    updateScroll();
    el.addEventListener("scroll", updateScroll);
    const ro = new ResizeObserver(updateScroll);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateScroll);
      ro.disconnect();
    };
  }, [seasons.length]);

  const scrollTabs = (direction: "left" | "right") => {
    const el = tabsListRef.current;
    if (!el) return;
    el.scrollBy({ left: direction === "left" ? -200 : 200, behavior: "smooth" });
  };

  return (
    <div className="rounded-xl border border-border bg-surface">
      <Tabs
        value={String(activeSeason)}
        onValueChange={(v) => {
          seasonTouched.current = true;
          setActiveSeason(Number(v));
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 pt-4">
          <div className="relative order-first flex w-full min-w-0 items-center sm:order-none sm:w-auto sm:flex-1">
            <TabsList
              ref={tabsListRef}
              className="scrollbar-hide flex h-auto min-h-0 min-w-0 flex-1 flex-nowrap items-center justify-start overflow-x-auto overflow-y-hidden bg-transparent p-0"
            >
              {seasons.map((seasonInfo) => (
                <TabsTrigger
                  key={seasonInfo.season_number}
                  value={String(seasonInfo.season_number)}
                  className="shrink-0 rounded-none border-b-2 border-transparent px-4 py-3 text-sm data-[state=active]:border-primary data-[state=active]:text-primary"
                >
                  Season {seasonInfo.season_number} ({seasonInfo.episode_count})
                </TabsTrigger>
              ))}
            </TabsList>
            {canScroll.left && (
              <button
                type="button"
                onClick={() => scrollTabs("left")}
                className="absolute left-0 top-1/2 z-10 -translate-y-1/2 rounded-full bg-background/90 p-1 shadow-md backdrop-blur-sm"
                aria-label="Scroll seasons left"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
            {canScroll.right && (
              <button
                type="button"
                onClick={() => scrollTabs("right")}
                className="absolute right-0 top-1/2 z-10 -translate-y-1/2 rounded-full bg-background/90 p-1 shadow-md backdrop-blur-sm"
                aria-label="Scroll seasons right"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
          <TrailerButton
            mediaType="tv"
            tmdbId={series.id}
            season={activeSeason}
            variant="icon"
          />
          {/* Desktop: split button (main action + dropdown) */}
          <div className="mb-2 hidden shrink-0 items-stretch sm:flex">
            <Button
              variant="outline"
              size="sm"
              onClick={markWholeSeason}
              disabled={
                isLoading ||
                allSeasonWatched ||
                bulkMutation.isPending ||
                releasedInSeason.length === 0
              }
              className="rounded-r-none border-r-0"
            >
              <CheckCheck className="mr-1.5 h-4 w-4" />
              {allSeasonWatched ? "Season watched" : "Mark season as watched"}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={bulkMutation.isPending || allSeasonsMutation.isPending}
                  className="rounded-l-none px-2"
                  aria-label="More marking options"
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={() => allSeasonsMutation.mutate()}
                  disabled={allSeasonsMutation.isPending}
                >
                  Mark all seasons as watched
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {/* Mobile: single compact dropdown button */}
          <div className="mb-2 shrink-0 sm:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="px-2"
                  disabled={
                    isLoading || bulkMutation.isPending || allSeasonsMutation.isPending
                  }
                  aria-label="Marking options"
                >
                  <CheckCheck className="h-4 w-4" />
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={markWholeSeason}
                  disabled={
                    allSeasonWatched || releasedInSeason.length === 0
                  }
                >
                  Mark season as watched
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => allSeasonsMutation.mutate()}
                  disabled={allSeasonsMutation.isPending}
                >
                  Mark all seasons as watched
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {seasons.map((seasonInfo) => (
          <TabsContent
            key={seasonInfo.season_number}
            value={String(seasonInfo.season_number)}
            className="m-0"
          >
            <ScrollArea className="h-[500px]">
              {isLoading ? (
                <div className="p-8 text-center text-muted-foreground">
                  Loading episodes...
                </div>
              ) : !seasonDetails?.episodes?.length ? (
                <div className="p-8 text-center text-muted-foreground">
                  No episodes available.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {seasonDetails.episodes.map((ep) => {
                    const watched = isWatched(ep);
                    const still = posterUrl(ep.still_path, "w300");
                    const countdown = getReleaseCountdown(ep.air_date);
                    const unreleased = countdown !== null;
                    return (
                      <li
                        key={ep.id}
                        className="flex items-center gap-4 p-4 transition-colors hover:bg-secondary/30"
                      >
                        <div className="aspect-video w-32 flex-shrink-0 overflow-hidden rounded-md border border-border bg-muted sm:w-40">
                          {still ? (
                            <img decoding="async"
                              src={still}
                              alt={ep.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                              No image
                            </div>
                          )}
                        </div>
                        <label
                          htmlFor={`ep-${ep.id}`}
                          className={`flex-1 ${unreleased ? "cursor-default" : "cursor-pointer"}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-foreground">
                              {ep.episode_number}. {ep.name}
                            </span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              {ep.runtime ? (
                                <>
                                  <Clock className="h-3 w-3" />
                                  {ep.runtime} min
                                </>
                              ) : null}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {ep.overview || "No description."}
                          </p>
                        </label>
                        {unreleased ? (
                          <span className="flex-shrink-0 whitespace-nowrap text-xs font-medium text-muted-foreground">
                            in {countdown}
                          </span>
                        ) : (
                          <Checkbox
                            id={`ep-${ep.id}`}
                            checked={watched}
                            onCheckedChange={() => toggleEpisode(ep)}
                            className="h-6 w-6 flex-shrink-0"
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </ScrollArea>
          </TabsContent>
        ))}
      </Tabs>

      <Dialog
        open={pendingPrompt !== null}
        onOpenChange={(open) => {
          if (!open) setPendingPrompt(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark previous episodes as watched?</DialogTitle>
            <DialogDescription>
              There {pendingPrompt && pendingPrompt.previous.length === 1 ? "is" : "are"}{" "}
              {pendingPrompt?.previous.length} earlier episode
              {pendingPrompt && pendingPrompt.previous.length === 1 ? "" : "s"} in this
              season that you haven't marked yet. Do you want to mark them as watched too?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="grid grid-cols-3 gap-2 sm:flex sm:flex-row sm:flex-nowrap">
            <Button
              variant="ghost"
              onClick={neverAskAgain}
              aria-label="Never for this series"
              title="Never for this series"
              className="min-w-0 px-2 text-xs sm:mr-auto sm:px-3 sm:text-sm"
            >
              Never
            </Button>
            <Button
              variant="outline"
              onClick={markOnlyThis}
              aria-label="Only this one"
              title="Only this one"
              className="min-w-0 px-2 text-xs sm:px-3 sm:text-sm"
            >
              Only this
            </Button>
            <Button
              onClick={confirmMarkPrevious}
              aria-label="Yes, mark all previous"
              title="Yes, mark all previous"
              className="min-w-0 px-2 text-xs sm:px-3 sm:text-sm"
            >
              Mark previous
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmAll !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAll(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark all seasons as watched?</DialogTitle>
            <DialogDescription>
              This will mark {confirmAll?.episodes.length} released episode
              {confirmAll && confirmAll.episodes.length === 1 ? "" : "s"} across
              all seasons as watched. Episodes that haven't aired yet are not
              included.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAll(null)}>
              Cancel
            </Button>
            <Button
              onClick={confirmMarkAllSeasons}
              disabled={bulkMutation.isPending}
            >
              Mark all
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
