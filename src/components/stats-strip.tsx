import { Link } from "@tanstack/react-router";
import { Tv, Film, Clock, ListChecks } from "lucide-react";

interface StatsStripProps {
  totalEpisodes: number;
  totalMovies: number;
  totalMinutes: number;
  watchlistCount: number;
}

export function StatsStrip({
  totalEpisodes,
  totalMovies,
  totalMinutes,
  watchlistCount,
}: StatsStripProps) {
  const hours = Math.round(totalMinutes / 60);

  // `short` is what phones show: every label must fit on one line, otherwise the
  // numbers below land at different heights.
  const stats = [
    { label: "Episodes watched", short: "Eps watched", value: totalEpisodes, icon: Tv, suffix: "" },
    { label: "Movies watched", short: "Movies watched", value: totalMovies, icon: Film, suffix: "" },
    { label: "Hours watched", short: "Hours watched", value: hours, icon: Clock, suffix: "h" },
    { label: "In watchlist", short: "In watchlist", value: watchlistCount, icon: ListChecks, suffix: "" },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {stats.map((stat) => (
        <Link
          key={stat.label}
          to="/stats"
          aria-label={`${stat.label} — open stats`}
          className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/30 hover:bg-card"
        >
          <div className="flex items-center gap-2 text-muted-foreground">
            <stat.icon className="h-4 w-4 shrink-0" />
            <span className="text-[10px] font-medium uppercase tracking-wide sm:text-xs sm:tracking-wider">
              <span className="sm:hidden">{stat.short}</span>
              <span className="hidden sm:inline">{stat.label}</span>
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-foreground">
            {stat.value}
            <span className="text-lg text-muted-foreground">{stat.suffix}</span>
          </p>
        </Link>
      ))}
    </div>
  );
}
