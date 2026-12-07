import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { toBlob } from "html-to-image";
import { Share2, Download } from "lucide-react";
import { useRef } from "react";
import { X, Pause, Play, ChevronLeft, ChevronRight, Gem, Zap, Plane, Orbit, Trophy, BookOpen, Box as BoxIcon, Sparkles, Clapperboard, Film, Tv, Repeat2, Clock } from "lucide-react";
import { getBento, type BentoData, type BentoTitle } from "@/lib/bento.functions";
import { getMyProfile } from "@/lib/social.functions";
import { bentoYears, calendarMonths, latestBentoYear } from "@/lib/bento-calendar";
import { Button } from "@/components/ui/button";
import { timeBreakdown, timeComparisons } from "@/lib/bento";
import { BentoCell, BentoGrid, Onigiri, OnigiriCell, StatCell } from "@/components/bento-grid";

export const Route = createFileRoute("/_authenticated/bento")({
  head: () => ({ meta: [{ title: "Tomodachi Bento · Your year on screen" }, { name: "description", content: "Your Tomodachi viewing year: favorite shows, movies, rewatches and daily activity." }, { property: "og:title", content: "Tomodachi Bento · Your year on screen" }, { property: "og:description", content: "Unpack your year in shows, movies and memorable rewatches." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: BentoPage,
});

const ICONS = { ring: Gem, bolt: Zap, plane: Plane, orbit: Orbit, ball: Trophy, book: BookOpen, box: BoxIcon } as const;
const IMG = "https://image.tmdb.org/t/p";
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DURATION = 7000;
const fmt = (n: number) => n.toLocaleString("en-US");
const poster = (p: string | null | undefined, w = "w500") => (p ? `${IMG}/${w}${p}` : null);

type Slide = { key: string; content: ReactNode };

function BentoPage() {
  const navigate = useNavigate();
  const [year, setYear] = useState(latestBentoYear);
  const { data, isLoading, isError } = useQuery({ queryKey: ["bento", year], queryFn: () => getBento({ data: { year } }) });
  const close = () => navigate({ to: "/" });
  return (
    <div className="bento-sesame fixed inset-0 z-[60] flex items-center justify-center bg-bento-ink font-bento-sans text-bento-cream">
      {isLoading || !data ? (
        <div className="text-center">
          <Onigiri loading={!isError} className="mx-auto h-20 w-20" />
          <p className="mt-4 text-sm font-semibold">{isError ? "Couldn't prepare your bento." : "Packing your bento…"}</p>
          {isError && <button onClick={close} className="mt-4 text-sm underline">Back home</button>}
        </div>
      ) : (
        <Stories key={year} data={data} onClose={close} onYear={setYear} />
      )}
    </div>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-bold uppercase tracking-[0.18em] opacity-70">{children}</p>;
}
function Rank({ n, className = "" }: { n: number; className?: string }) {
  return <span className={`font-bento leading-[.85] ${className}`}>{String(n).padStart(2, "0")}</span>;
}
function Headline({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mb-3">
      <Kicker>{kicker}</Kicker>
      <p className="font-bento text-4xl uppercase leading-[.9] sm:text-5xl">{title}</p>
    </div>
  );
}

type PosterItem = { key: string | number; title: string; poster_path: string | null; meta: string };

function TopBlock({ items }: { items: PosterItem[] }) {
  return <ol className="bento-ranking min-h-0 flex-1">
    {items.slice(0, 10).map((x, k) => <li key={x.key} className="bento-cell bento-ranked-title" style={{ "--i": k } as CSSProperties}>
      <div className="bento-ranked-cover">
        {x.poster_path ? <img src={poster(x.poster_path, "w342") ?? undefined} alt={x.title} decoding="async" /> : <Film className="h-8 w-8 text-bento-salmon" />}
        <span className="absolute -left-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-bento-salmon px-1 font-bento text-sm leading-none text-bento-ink shadow-sm">{k + 1}</span>
      </div>
      <div className="flex min-w-0 flex-1 items-start">
        <div className="min-w-0"><p className="line-clamp-3 text-xs font-bold leading-tight sm:text-sm">{x.title}</p><p className="mt-1 text-[10px] text-bento-matcha sm:text-xs">{x.meta}</p></div>
      </div>
    </li>)}
  </ol>;
}

function TopTitles({ items, metaOf }: { items: BentoTitle[]; metaOf: (x: BentoTitle) => string }) {
  return <TopBlock items={items.map((x) => ({ key: x.tmdb_id, title: x.title, poster_path: x.poster_path, meta: metaOf(x) }))} />;
}

function buildSlides(d: BentoData, onYear: (y: number) => void): Slide[] {
  const t = timeBreakdown(d.totalMinutes);
  const comps = timeComparisons(d.totalMinutes);
  const s: Slide[] = [];

  const years = bentoYears(d.years);
  s.push({ key: "intro", content: (
    <div className="bento-intro relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-[28px] bg-bento-nori p-6 sm:p-10">
      <div className="relative z-10 flex items-center gap-2">
        <Kicker>Your year, packed with stories</Kicker>
        {years.length > 1 && <select aria-label="Pick a year" value={d.year} onChange={(e) => onYear(Number(e.target.value))} className="pointer-events-auto ml-auto rounded-md border border-bento-cream/20 bg-bento-ink px-2 py-1 text-xs text-bento-cream">{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>}
      </div>
      <div className="relative z-10"><p className="text-4xl font-extrabold leading-tight sm:text-6xl">Tomodachi<br /><span className="text-bento-salmon">Bento</span></p><p className="mt-4 font-bento text-8xl text-bento-tamago sm:text-9xl">{d.year}</p></div>
      <div className="relative z-10 flex items-end justify-between gap-4"><p className="max-w-60 text-base font-semibold">All the stories that made your year.</p><Onigiri className="h-24 w-24 sm:h-40 sm:w-40" /></div>
      <Sparkles className="absolute right-[8%] top-[12%] h-12 w-12 rotate-12 text-bento-tamago sm:h-16 sm:w-16" />
      <Clapperboard className="absolute right-[8%] top-[56%] h-10 w-10 -rotate-12 text-bento-salmon sm:h-14 sm:w-14" />
      <Film className="absolute bottom-[24%] right-[8%] h-12 w-12 rotate-12 text-bento-matcha" />
    </div>
  ) });

  if (d.totalMinutes === 0) {
    s.push({ key: "empty", content: (
      <BentoGrid>
        <BentoCell span="4x2" hero tone="plum" kicker="Nothing yet">
          <p className="font-bento text-5xl uppercase leading-[.9]">Your {d.year} bento is empty</p>
        </BentoCell>
        <BentoCell span="3x1" tone="surface"><p className="text-sm font-semibold">Mark episodes and movies as watched, or import your history.</p></BentoCell>
        <OnigiriCell />
      </BentoGrid>
    ) });
    return s;
  }

  s.push({ key: "time", content: (
    <>
      <Headline kicker="Every episode. Every film." title="Your screen time" />
      <div className="grid min-h-0 flex-1 grid-cols-6 grid-rows-[1.6fr_1fr_1fr] gap-(--bento-gutter)">
        <div className="bento-cell bento-pattern col-span-6 flex flex-col justify-between rounded-[28px] bg-bento-tamago p-5 text-bento-ink" style={{ "--i": 0 } as CSSProperties}>
          <Kicker>Total watch time</Kicker>
          <div className="flex items-baseline gap-3"><span className="font-bento text-8xl leading-[.85]">{fmt(Math.round(t.hours))}</span><span className="text-2xl font-bold">hours</span></div>
          <div>
            <div className="mb-1.5 flex justify-between text-xs font-bold"><span>{t.percentOfYear}% of your year</span><span>365 days</span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-bento-ink/15"><div className="h-full rounded-full bg-bento-ink" style={{ width: `${Math.min(100, Math.max(2, t.percentOfYear))}%` }} /></div>
          </div>
        </div>
        {[{ v: fmt(t.days), l: "days non-stop", c: "bg-bento-salmon text-bento-ink" }, { v: fmt(t.months), l: "months non-stop", c: "bg-bento-plum text-bento-cream" }].map(({ v, l, c }, k) => <div key={l} className={`bento-cell col-span-3 flex flex-col justify-between rounded-[20px] p-4 ${c}`} style={{ "--i": k + 1 } as CSSProperties}><Clock className="h-6 w-6 opacity-80" /><div><p className="font-bento text-6xl leading-[.9]">{v}</p><p className="text-sm font-semibold opacity-80">{l}</p></div></div>)}
        {[{ icon: Tv, value: fmt(d.episodes), label: "Episodes" }, { icon: Film, value: fmt(d.movies), label: "Movies" }, { icon: Repeat2, value: fmt(d.rewatches.count), label: "Rewatches" }].map(({ icon: I, value, label }, k) => <div key={label} className="bento-cell col-span-2 flex flex-col justify-between rounded-[20px] bg-bento-ink-2 p-4" style={{ "--i": k + 3 } as CSSProperties}><I className="h-6 w-6 text-bento-salmon" /><div className="min-w-0"><p className="truncate font-bento text-4xl leading-none">{value}</p><p className="mt-1 text-xs font-semibold opacity-70">{label}</p></div></div>)}
      </div>
      {d.excludedBulk > 0 && <p className="mt-3 text-[10px] opacity-60">{fmt(d.excludedBulk)} entries logged in bulk without a reliable viewing date are excluded.</p>}
    </>
  ) });

  if (comps.length) s.push({ key: "comp", content: (
    <>
      <Headline kicker={`${fmt(Math.round(t.hours))} hours could also be…`} title="A little perspective" />
      <BentoGrid>
        {(() => { const list = timeComparisons(d.totalMinutes, 6); return list.map((c, k) => { const I = ICONS[c.icon]; const n = c.count >= 10 ? fmt(Math.round(c.count)) : (Math.round(c.count * 10) / 10).toString(); const hero = k === 0; const last = k === list.length - 1 && list.length % 2 === 0; return (
          <BentoCell key={c.text} hero={hero} span={hero ? "4x2" : last ? "4x1" : "2x1"} tone={hero ? "tamago" : (["surface", "plum", "nori", "salmon", "surface"] as const)[(k - 1) % 5]} className={`justify-between ${k % 3 === 2 ? "bento-pattern" : ""}`}>
            <div className="flex items-start justify-between gap-2"><p className={`font-bento leading-none ${hero ? "text-7xl sm:text-8xl" : "text-4xl"}`}>{n}×</p><I className={`shrink-0 ${hero ? "h-12 w-12" : "h-6 w-6"} opacity-80`} /></div>
            <p className={`${hero ? "text-lg" : "line-clamp-2 text-xs"} font-semibold`}>{c.text}</p>
          </BentoCell>
        ); }); })()}
      </BentoGrid>
    </>
  ) });

  if (d.topShows.length) s.push({ key: "shows", content: (
    <>
      <Headline kicker={`${fmt(d.episodes)} episodes · ${d.showsCount} shows`} title={`Top ${d.topShows.length} shows`} />
      <TopTitles items={d.topShows} metaOf={(x) => `${x.count} eps · ${Math.round(x.minutes / 60)}h`} />
    </>
  ) });
  if (d.topMovies.length) s.push({ key: "movies", content: (
    <>
      <Headline kicker={`${fmt(d.movies)} movies watched`} title={`Top ${d.topMovies.length} movies`} />
      <TopTitles items={d.topMovies} metaOf={(x) => `${x.count}× watched · ${Math.round(x.minutes / 60 * 10) / 10}h`} />
    </>
  ) });

  if (d.topGenres.length) {
    const max = d.topGenres[0].minutes || 1;
    s.push({ key: "genres", content: (
      <>
        <Headline kicker="What you craved" title="Top genres" />
        <BentoGrid>
          <BentoCell span="4x2" hero tone="salmon" kicker="#1 genre" className="bento-pattern">
            <p className="font-bento uppercase leading-[.85]" style={{ fontSize: "clamp(2.5rem, 16cqw, 6rem)" }}>{d.topGenres[0].name}</p>
            <p className="text-sm font-semibold">{fmt(d.topGenres[0].titles)} titles · {fmt(Math.round(d.topGenres[0].minutes / 60))} hours</p>
          </BentoCell>
          {d.topGenres.slice(1).map((g, i) => (
            <BentoCell key={g.name} span={i === d.topGenres.length - 2 && i % 2 === 0 ? "4x1" : "2x1"} tone={i % 2 ? "nori" : "surface"} className={i % 2 ? "bento-pattern" : ""}>
              <div className="flex items-baseline gap-2"><Rank n={i + 2} className="text-2xl text-bento-salmon" /><span className="truncate text-sm font-bold">{g.name}</span></div>
              <p className="text-[11px] opacity-70">{fmt(g.titles)} titles · {fmt(Math.round(g.minutes / 60))}h</p>
              <div className="bento-chopstick" style={{ "--p": g.minutes / max, "--accent": "var(--bento-salmon)" } as CSSProperties} />
            </BentoCell>
          ))}
        </BentoGrid>
      </>
    ) });
  }

  const rwSlide = (key: string, title: string, kicker: string, list: BentoData["rewatches"]["top"]) => {
    if (!list.length) return;
    const times = list.reduce((n, r) => n + r.times, 0);
    const label = (r: BentoData["rewatches"]["top"][number]) => (r.season_number != null ? r.title.includes(" · Season ") ? r.title : `${r.title} · Season ${r.season_number}` : r.title);
    const meta = (r: BentoData["rewatches"]["top"][number]) => `${r.times}× again · ${Math.round(r.minutes / 60 * 10) / 10}h${r.parts > 1 ? ` · ${r.parts} films` : ""}`;
    s.push({ key, content: (
      <>
        <Headline kicker={`${kicker} · ${times}×`} title={title} />
        <TopBlock items={list.slice(0, 10).map((r) => ({ key: r.key, title: label(r), poster_path: r.poster_path, meta: meta(r) }))} />
      </>
    ) });
  };
  if (d.rewatches.count > 0) {
    s.push({ key: "rewatch", content: (
      <>
        <Headline kicker="Stories you chose to watch again" title="Your rewatches" />
        <BentoGrid>
          <StatCell hero span="2x2" tone="plum" kicker="Repeat viewings" value={d.rewatches.count} unit="×" label="Rewatched movies and TV seasons" />
          <BentoCell span="2x2" tone="nori" className="bento-pattern justify-center gap-4"><Repeat2 className="h-10 w-10 text-bento-salmon" /><p className="font-bento text-5xl">{fmt(Math.round(d.rewatches.minutes / 60))}h</p><p className="text-sm">Spent revisiting familiar stories</p></BentoCell>
          <StatCell span="2x1" tone="salmon" kicker="Seasons" value={d.rewatches.top.filter((r) => r.media_type === "tv").reduce((n, r) => n + r.times, 0)} index={2} />
          <StatCell span="1x1" tone="surface" kicker="Movies" value={d.rewatches.top.filter((r) => r.media_type !== "tv").reduce((n, r) => n + r.times, 0)} index={3} />
          <OnigiriCell />
          <BentoCell span="4x3" tone="surface" kicker="Most rewatched" className="gap-2">
            <div className="grid min-h-0 flex-1 grid-cols-3 gap-2">
              {d.rewatches.top.slice(0, 3).map((r, k) => (
                <div key={r.key} className="relative min-h-0 overflow-hidden rounded-xl bg-bento-ink-2">
                  {r.poster_path && <img src={poster(r.poster_path, "w342") ?? undefined} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover" />}
                  <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-bento-ink to-transparent p-2 pt-8">
                    <Rank n={k + 1} className="text-2xl text-bento-salmon" />
                    <p className="truncate text-xs font-bold">{r.title}</p>
                    <p className="text-[10px] opacity-80">{r.times}× again</p>
                  </div>
                </div>
              ))}
            </div>
          </BentoCell>
        </BentoGrid>
      </>
    ) });
    rwSlide("rewatch-tv", "Shows rewatched", "Back for more seasons", d.rewatches.top.filter((r) => r.media_type === "tv"));
    rwSlide("rewatch-movie", "Movies rewatched", "Played on repeat", d.rewatches.top.filter((r) => r.media_type !== "tv"));
  }

  if (d.topMonth || d.topDay) s.push({ key: "peak", content: (
    <>
      <Headline kicker="A year in little squares" title="Your viewing calendar" />
      <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {d.topMonth && <p><span className="text-bento-salmon">Peak month</span> · {MONTHS[d.topMonth.month]} · {fmt(Math.round(d.topMonth.minutes / 60))}h</p>}
        {d.topDay && <p><span className="text-bento-salmon">Peak day</span> · {new Date(d.topDay.date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })} · {fmt(d.topDay.minutes)} min</p>}
      </div>
      <CalendarStats activity={d.activity} />
      <div className="bento-calendar min-h-0 flex-1">
        {calendarMonths(d.year, d.activity).map((month) => <div key={month.month} className="bento-cell flex min-h-0 flex-col justify-between rounded-xl bg-bento-ink-2 p-2">
          <div className="mb-1.5 flex items-baseline justify-between"><p className="text-xs font-bold uppercase tracking-wider">{MONTHS[month.month]?.slice(0, 3)}</p><p className="font-bento text-sm text-bento-salmon">{fmt(Math.round(month.days.reduce((n, x) => n + x.minutes, 0) / 60))}h</p></div>
          <div className="mx-auto grid w-[88%] grid-cols-7 gap-[2px]">
            {Array.from({ length: month.offset }, (_, k) => <span key={`pad-${k}`} />)}
            {month.days.map((day) => <span key={day.date} title={`${day.date}: ${day.minutes} min`} aria-label={`${day.date}: ${day.minutes} minutes watched`} className={`bento-day bento-day-${day.level}`} />)}
          </div>
        </div>)}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] opacity-80"><span>Less</span>{[0,1,2,3,4].map((n) => <span key={n} className={`bento-day bento-day-${n} h-3 w-3`} />)}<span>More time watched</span></div>
    </>
  ) });

  s.push({ key: "summary", content: <Summary d={d} hours={Math.round(t.hours)} /> });
  return s;
}

function CalendarStats({ activity }: { activity: { date: string; minutes: number }[] }) {
  const days = activity.filter((a) => a.minutes > 0).map((a) => a.date).sort();
  let best = 0, run = 0, prev = 0;
  for (const x of days) { const t = Date.parse(x); run = t - prev === 864e5 ? run + 1 : 1; prev = t; best = Math.max(best, run); }
  return (
    <div className="mb-3 grid grid-cols-2 gap-2">
      <div className="rounded-xl bg-bento-tamago p-3 text-bento-ink"><p className="text-[10px] font-bold uppercase tracking-widest">Active days</p><p className="font-bento text-3xl">{fmt(days.length)}</p></div>
      <div className="rounded-xl bg-bento-plum p-3"><p className="text-[10px] font-bold uppercase tracking-widest">Longest streak</p><p className="font-bento text-3xl">{fmt(best)} <span className="text-base">days</span></p></div>
    </div>
  );
}

function MiniList({ kicker, items, tone }: { kicker: string; items: BentoTitle[]; tone: "surface" | "nori" }) {
  return (
    <BentoCell span="2x4" tone={tone} kicker={kicker} className="justify-start gap-1.5">
      <ol className="grid min-h-0 flex-1 auto-rows-fr gap-1">
        {items.map((x, i) => (
          <li key={x.tmdb_id} className="flex min-h-0 min-w-0 items-center gap-1.5">
            <Rank n={i + 1} className="w-6 shrink-0 text-base text-bento-salmon" />
            {x.poster_path && <img src={poster(x.poster_path, "w92") ?? undefined} alt="" decoding="async" className="aspect-[2/3] h-full max-h-10 w-auto shrink-0 rounded-lg object-cover" />}
            <span className="min-w-0 truncate text-xs font-semibold">{x.title}</span>
          </li>
        ))}
      </ol>
    </BentoCell>
  );
}

function Summary({ d, hours }: { d: BentoData; hours: number }) {
  const { data: me } = useQuery({ queryKey: ["me"], queryFn: () => getMyProfile() });
  const name = me?.display_name ?? me?.username ?? "";
  return (
    <BentoGrid>
      <BentoCell span="3x1" hero tone="salmon" className="flex-row items-center justify-start gap-3">
        {me?.avatar_url ? (
          <img src={me.avatar_url} alt="" className="h-12 w-12 shrink-0 rounded-full border-2 border-bento-ink object-cover" />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-bento-ink font-bento text-3xl text-bento-cream">{name.slice(0, 1).toUpperCase()}</span>
        )}
        <div className="min-w-0 max-w-full">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] opacity-70">My {d.year} bento</p>
          <p className="truncate font-bento text-2xl uppercase leading-[.9]">{name}</p>
          <p className="truncate text-xs font-semibold">@{me?.username}</p>
        </div>
      </BentoCell>
      <OnigiriCell done />
      <StatCell span="1x1" tone="tamago" kicker="Hours" value={hours} index={1} />
      <StatCell span="1x1" kicker="Eps" value={d.episodes} index={2} />
      <StatCell span="1x1" tone="nori" kicker="Movies" value={d.movies} index={3} />
      <BentoCell span="1x1" tone="plum" kicker="Genre">
        <p className="line-clamp-2 break-words font-bento text-lg uppercase leading-[.95]">{d.topGenres[0]?.name ?? "—"}</p>
      </BentoCell>
      {d.topShows.length > 0 && <MiniList kicker="Top shows" items={d.topShows.slice(0, 10)} tone="surface" />}
      {d.topMovies.length > 0 && <MiniList kicker="Top movies" items={d.topMovies.slice(0, 10)} tone="nori" />}
    </BentoGrid>
  );
}

const CARD_W = 450;
const CARD_H = 800;

let fontCssCache: Promise<string> | null = null;
function fontCss() {
  fontCssCache ??= (async () => {
    const link = document.querySelector<HTMLLinkElement>('link[href*="fonts.googleapis.com/css"]');
    if (!link) return "";
    let css = await (await fetch(link.href)).text();
    const urls = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))];
    await Promise.all(urls.map(async (u) => {
      const b = await (await fetch(u)).blob();
      const data = await new Promise<string>((r) => { const f = new FileReader(); f.onload = () => r(String(f.result)); f.readAsDataURL(b); });
      css = css.split(u).join(data);
    }));
    return css;
  })().catch(() => "");
  return fontCssCache;
}

function Stories({ data, onClose, onYear }: { data: BentoData; onClose: () => void; onYear: (y: number) => void }) {
  const slides = useMemo(() => buildSlides(data, onYear), [data, onYear]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const next = useCallback(() => setI((v) => (v < slides.length - 1 ? v + 1 : v)), [slides.length]);
  const prev = useCallback(() => setI((v) => Math.max(0, v - 1)), []);
  const last = i === slides.length - 1;

  useEffect(() => {
    if (paused || last) return;
    const t = setTimeout(next, DURATION);
    return () => clearTimeout(t);
  }, [i, paused, last, next]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") prev();
      else if (e.key === " ") setPaused((p) => !p); else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [next, prev, onClose]);
  const [touchX, setTouchX] = useState<number | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [scale, setScale] = useState<number | null>(null);
  useEffect(() => {
    const fit = () => setScale(window.innerWidth < 640 ? null : Math.min(1.15, (window.innerHeight * 0.94) / CARD_H, (window.innerWidth - 140) / CARD_W));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const slide = slides[i];
  const share = async () => {
    const el = cardRef.current;
    if (!el || !slide) return;
    setPaused(true);
    setSaving(true);
    el.dataset.exporting = "";
    try {
      await document.fonts.ready;
      const blob = await toBlob(el, {
        pixelRatio: 2,
        width: el.offsetWidth,
        height: el.offsetHeight,
        style: { transform: "none" },
        cacheBust: true,
        imagePlaceholder: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
        fontEmbedCSS: await fontCss(),
        filter: (n) => !(n instanceof HTMLElement && n.dataset.exportIgnore !== undefined),
      });
      if (!blob) return;
      const name = `tomodachi-bento-${data.year}-${i + 1}.png`;
      const file = new File([blob], name, { type: "image/png" });
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: "My Tomodachi Bento" }); return; }
        catch (e) { if ((e as DOMException).name === "AbortError") return; }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } finally { delete el.dataset.exporting; setSaving(false); }
  };
  if (!slide) return null;

  return (
    <div className="flex w-full items-center justify-center gap-3 px-0 sm:px-6">
      <Button variant="ghost" size="icon" aria-label="Previous slide" onClick={prev} className="hidden h-12 w-12 items-center justify-center rounded-full bg-bento-ink-2 transition-colors duration-150 hover:bg-bento-nori sm:flex"><ChevronLeft /></Button>
      <div className="relative h-dvh w-full sm:shrink-0" style={scale ? { width: CARD_W * scale, height: CARD_H * scale } : undefined}>
      <div
        ref={cardRef}
        className="relative h-full w-full overflow-hidden bg-bento-ink sm:absolute sm:left-0 sm:top-0 sm:origin-top-left sm:rounded-[28px] sm:border sm:border-bento-cream/10"
        style={scale ? { width: CARD_W, height: CARD_H, transform: `scale(${scale})` } : undefined}
        onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
        onTouchEnd={(e) => { if (touchX === null) return; const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 50) { if (dx < 0) next(); else prev(); } setTouchX(null); }}
      >
        <div data-export-ignore className="absolute inset-x-3 top-3 z-30 flex gap-1">
          {slides.map((s, idx) => (
            <div key={s.key} className="h-1 flex-1 overflow-hidden rounded-full bg-bento-cream/20">
              <div
                key={`${s.key}-${i}`}
                className="h-full origin-left bg-bento-tamago"
                style={idx < i || (idx === i && last) ? {} : idx === i ? { animation: `bento-progress ${DURATION}ms linear both`, animationPlayState: paused ? "paused" : "running" } : { transform: "scaleX(0)" }}
              />
            </div>
          ))}
        </div>
        <div data-export-ignore className="absolute right-2 top-6 z-30 flex gap-1">
          <Button variant="ghost" size="icon" aria-label="Share slide" disabled={saving} onClick={share} className="rounded-full p-2 transition-colors duration-150 hover:bg-bento-cream/10">{saving ? <Download className="h-5 w-5 animate-pulse" /> : <Share2 className="h-5 w-5" />}</Button>
          <Button variant="ghost" size="icon" aria-label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)} className="rounded-full p-2 transition-colors duration-150 hover:bg-bento-cream/10">{paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}</Button>
          <Button variant="ghost" size="icon" aria-label="Close bento" onClick={onClose} className="rounded-full p-2 transition-colors duration-150 hover:bg-bento-cream/10"><X className="h-5 w-5" /></Button>
        </div>
        <button data-export-ignore aria-label="Previous" className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-default" onClick={prev} />
        <button data-export-ignore aria-label="Next" className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-default" onClick={next} />
        <div key={slide.key} className="pointer-events-none relative z-20 flex h-full flex-col overflow-hidden px-4 pb-4 pt-16 sm:px-6 sm:pb-6 [&_button]:pointer-events-auto">
          {slide.content}
        </div>
      </div>
      </div>
      <Button variant="ghost" size="icon" aria-label="Next slide" onClick={next} className="hidden h-12 w-12 items-center justify-center rounded-full bg-bento-ink-2 transition-colors duration-150 hover:bg-bento-nori sm:flex"><ChevronRight /></Button>
    </div>
  );
}
