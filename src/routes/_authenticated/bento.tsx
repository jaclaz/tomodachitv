import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { X, Pause, Play, ChevronLeft, ChevronRight, Gem, Zap, Plane, Orbit, Trophy, BookOpen, Box as BoxIcon } from "lucide-react";
import { getBento, type BentoData, type BentoTitle } from "@/lib/bento.functions";
import { getMyProfile } from "@/lib/social.functions";
import { timeBreakdown, timeComparisons } from "@/lib/bento";
import { BentoCell, BentoGrid, Onigiri, OnigiriCell, StatCell } from "@/components/bento-grid";

export const Route = createFileRoute("/_authenticated/bento")({
  head: () => ({ meta: [{ title: "Tomodachi Bento" }] }),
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
  const [year, setYear] = useState(new Date().getFullYear());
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

/** #1 spans 2x2, #2–#5 are 1x1; every tile is 2:3 so covers fill it with no empty space. */
function PosterWall({ items }: { items: PosterItem[] }) {
  return (
    <div className="grid shrink-0 grid-cols-4 gap-(--bento-gutter)">
      {items.slice(0, 5).map((x, k) => (
        <div key={x.key} className={`bento-cell relative aspect-[2/3] overflow-hidden bg-bento-ink-2 ${k === 0 ? "col-span-2 row-span-2 rounded-[28px]" : "rounded-[16px]"}`} style={{ "--i": k } as CSSProperties}>
          {x.poster_path && <img src={poster(x.poster_path, k === 0 ? "w780" : "w342") ?? undefined} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-linear-to-t from-bento-ink/95 via-transparent to-transparent" />
          <div className={`absolute inset-x-0 bottom-0 flex flex-col [text-shadow:0_1px_8px_var(--bento-ink)] ${k === 0 ? "p-4" : "p-2"}`}>
            <Rank n={k + 1} className={`text-bento-tamago ${k === 0 ? "text-5xl" : "text-xl"}`} />
            <p className={`line-clamp-2 font-bold leading-tight ${k === 0 ? "text-sm" : "text-[10px]"}`}>{x.title}</p>
            {k === 0 && <p className="text-[11px] opacity-80">{x.meta}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

function TopBlock({ items }: { items: PosterItem[] }) {
  const rest = items.slice(5);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-(--bento-gutter)">
      <PosterWall items={items} />
      {rest.length > 0 && (
        <BentoGrid>
          <RankList items={rest} start={6} metaOf={(k) => rest[k].meta} span="4x1" columns />
        </BentoGrid>
      )}
    </div>
  );
}

function RankList({ items, start, metaOf, kicker, tone = "surface", span = "2x3", rankTone = "text-bento-salmon", columns }: { columns?: boolean; items: { key: string | number; title: string; poster_path?: string | null }[]; start: number; metaOf: (i: number) => string; kicker?: string; tone?: "surface" | "nori"; span?: "2x3" | "2x2" | "4x1" | "4x2"; rankTone?: string }) {
  return (
    <BentoCell span={span} tone={tone} kicker={kicker} className="justify-start gap-2">
      <ol className={columns ? "grid min-h-0 flex-1 grid-cols-1 content-around gap-x-4 gap-y-1 @[24rem]:grid-cols-2" : "flex min-h-0 flex-1 flex-col justify-around gap-1"}>
        {items.map((x, k) => (
          <li key={x.key} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
            <Rank n={start + k} className={`w-8 text-2xl ${rankTone}`} />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold leading-tight">{x.title}</p>
              <p className="truncate text-[11px] opacity-70">{metaOf(k)}</p>
            </div>
          </li>
        ))}
      </ol>
    </BentoCell>
  );
}

function TopTitles({ items, metaOf }: { items: BentoTitle[]; metaOf: (x: BentoTitle) => string }) {
  return <TopBlock items={items.map((x) => ({ key: x.tmdb_id, title: x.title, poster_path: x.poster_path, meta: metaOf(x) }))} />;
}

function buildSlides(d: BentoData, onYear: (y: number) => void): Slide[] {
  const t = timeBreakdown(d.totalMinutes);
  const comps = timeComparisons(d.totalMinutes);
  const s: Slide[] = [];

  s.push({ key: "intro", content: (
    <BentoGrid>
      <BentoCell span="4x2" hero tone="tamago" kicker="Tomodachi Bento">
        <p className="font-bento leading-[.85]" style={{ fontSize: "clamp(5rem, 34cqw, 11rem)" }}>{d.year}</p>
      </BentoCell>
      <BentoCell span="3x1" tone="surface" className="justify-end">
        <p className="text-base font-semibold leading-snug">You watched. We packed it into a bento.</p>
      </BentoCell>
      <OnigiriCell />
      <BentoCell span="4x1" tone="nori" kicker="Pick a year">
        <div className="relative z-20 flex flex-wrap gap-1.5">
          {d.years.slice(0, 6).map((y) => (
            <button key={y} onClick={(e) => { e.stopPropagation(); onYear(y); }}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors duration-150 ${y === d.year ? "bg-bento-cream text-bento-ink" : "bg-bento-ink-2 hover:bg-bento-ink"}`}>{y}</button>
          ))}
        </div>
      </BentoCell>
    </BentoGrid>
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
    <BentoGrid>
      <StatCell hero span="2x2" tone="tamago" kicker="Time spent" value={Math.round(t.hours)} unit="hrs" />
      <StatCell span="1x2" tone="salmon" kicker="Eps" value={d.episodes} index={1} />
      <StatCell span="1x1" tone="plum" kicker="Rewatch" value={d.rewatches.count} index={2} />
      <OnigiriCell />
      <StatCell span="2x1" kicker="Days" value={Math.round(t.days)} label="of non-stop screen" index={4} />
      <StatCell span="2x1" tone="nori" kicker="Minutes" value={t.minutes} index={5} />
      <BentoCell span="4x1" tone="surface" kicker={`${t.percentOfYear}% of your year · ${t.months} months`}>
        <div className="bento-chopstick" style={{ "--p": Math.min(1, t.percentOfYear / 100 * 4) } as CSSProperties} />
        {d.excludedBulk > 0 && <p className="text-[10px] opacity-60">{fmt(d.excludedBulk)} titles logged in bulk without a real date aren't counted.</p>}
      </BentoCell>
    </BentoGrid>
  ) });

  if (comps.length) s.push({ key: "comp", content: (
    <>
      <Headline kicker={`${fmt(Math.round(t.hours))} hours is enough to`} title="Trade it for" />
      <BentoGrid>
        {comps.map((c, k) => {
          const I = ICONS[c.icon];
          const tone = (["plum", "salmon", "nori"] as const)[k] ?? "surface";
          const big = c.count >= 10 ? fmt(Math.round(c.count)) : String(Math.round(c.count * 10) / 10);
          return (
            <BentoCell key={c.text} span={k === 0 ? "4x2" : "2x2"} hero={k === 0} tone={tone}>
              <div className="flex items-start justify-between gap-3">
                <p className="font-bento leading-[.85]" style={{ fontSize: k === 0 ? "clamp(4rem, 24cqw, 9rem)" : "clamp(2.5rem, 13cqw, 5rem)" }}>{big}×</p>
                <I className={k === 0 ? "h-12 w-12 shrink-0" : "h-7 w-7 shrink-0"} />
              </div>
              <p className={`font-semibold leading-snug ${k === 0 ? "text-lg" : "text-sm"}`}>{c.text}</p>
            </BentoCell>
          );
        })}
        {comps.length < 3 && <OnigiriCell />}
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
      <TopTitles items={d.topMovies} metaOf={(x) => (x.count > 1 ? `${x.count}× watched` : `${x.minutes} min`)} />
    </>
  ) });

  if (d.topGenres.length) {
    const max = d.topGenres[0].minutes || 1;
    s.push({ key: "genres", content: (
      <>
        <Headline kicker="What you craved" title="Top genres" />
        <BentoGrid>
          <BentoCell span="4x2" hero tone="salmon" kicker="#1 genre">
            <p className="font-bento uppercase leading-[.85]" style={{ fontSize: "clamp(2.5rem, 16cqw, 6rem)" }}>{d.topGenres[0].name}</p>
            <p className="text-sm font-semibold">{fmt(d.topGenres[0].titles)} titles · {fmt(Math.round(d.topGenres[0].minutes / 60))} hours</p>
          </BentoCell>
          {d.topGenres.slice(1).map((g, i) => (
            <BentoCell key={g.name} span={i === d.topGenres.length - 2 && i % 2 === 0 ? "4x1" : "2x1"} tone={i % 2 ? "nori" : "surface"}>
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
    const label = (r: BentoData["rewatches"]["top"][number]) => (r.season_number != null ? `${r.title} · S${r.season_number}` : r.title);
    const meta = (r: BentoData["rewatches"]["top"][number]) => `${r.times}× again${r.parts > 1 ? ` · ${r.parts} films` : ""}`;
    s.push({ key, content: (
      <>
        <Headline kicker={`${kicker} · ${times}×`} title={title} />
        <TopBlock items={list.slice(0, 10).map((r) => ({ key: r.key, title: label(r), poster_path: r.poster_path, meta: meta(r) }))} />
      </>
    ) });
  };
  if (d.rewatches.count > 0) {
    s.push({ key: "rewatch", content: (
      <BentoGrid>
        <StatCell hero span="4x2" tone="plum" kicker="Comfort food · second helpings" value={d.rewatches.count} unit="×" label={`${fmt(Math.round(d.rewatches.minutes / 60))} hours watched again`} />
        <StatCell span="2x1" tone="salmon" kicker="Shows" value={d.rewatches.top.filter((r) => r.media_type === "tv").reduce((n, r) => n + r.times, 0)} index={1} />
        <StatCell span="2x1" tone="nori" kicker="Movies" value={d.rewatches.top.filter((r) => r.media_type === "movie").reduce((n, r) => n + r.times, 0)} index={2} />
        <OnigiriCell />
        <BentoCell span="3x1" tone="surface" className="justify-end"><p className="text-base font-semibold leading-snug">Some bites are worth a second taste.</p></BentoCell>
      </BentoGrid>
    ) });
    rwSlide("rewatch-tv", "Shows rewatched", "Back for more seasons", d.rewatches.top.filter((r) => r.media_type === "tv"));
    rwSlide("rewatch-movie", "Movies rewatched", "Played on repeat", d.rewatches.top.filter((r) => r.media_type !== "tv"));
  }

  if (d.topMonth || d.topDay) s.push({ key: "peak", content: (
    <>
      <Headline kicker="When you went all in" title="Peak moments" />
      <BentoGrid>
        {d.topMonth && (
          <BentoCell span="4x2" hero tone="salmon" kicker="Busiest month">
            <p className="font-bento uppercase leading-[.85]" style={{ fontSize: "clamp(3rem, 20cqw, 8rem)" }}>{MONTHS[d.topMonth.month]}</p>
            <p className="text-sm font-semibold">{fmt(Math.round(d.topMonth.minutes / 60))} hours on screen</p>
          </BentoCell>
        )}
        {d.topDay && (
          <BentoCell span="3x1" tone="surface" kicker="Biggest binge day">
            <p className="font-bento text-3xl uppercase leading-[.9]">{new Date(d.topDay.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
            <p className="text-[11px] opacity-70">{fmt(d.topDay.minutes)} min{d.topDay.episodes ? ` · ${d.topDay.episodes} episodes` : ""}</p>
          </BentoCell>
        )}
        <OnigiriCell />
      </BentoGrid>
    </>
  ) });

  s.push({ key: "summary", content: <Summary d={d} hours={Math.round(t.hours)} /> });
  return s;
}

function MiniList({ kicker, items, tone }: { kicker: string; items: BentoTitle[]; tone: "surface" | "nori" }) {
  return (
    <BentoCell span="2x3" tone={tone} kicker={kicker} className="justify-start gap-1.5">
      <ol className="flex flex-1 flex-col justify-around">
        {items.map((x, i) => (
          <li key={x.tmdb_id} className="flex min-w-0 items-center gap-1.5">
            <Rank n={i + 1} className="w-6 shrink-0 text-base text-bento-salmon" />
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
      <BentoCell span="4x1" hero tone="salmon" className="flex-row items-center justify-start gap-3">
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
      <StatCell span="2x1" tone="tamago" kicker="Hours" value={hours} index={1} />
      <StatCell span="1x1" kicker="Episodes" value={d.episodes} index={2} />
      <StatCell span="1x1" tone="nori" kicker="Movies" value={d.movies} index={3} />
      {d.topShows.length > 0 && <MiniList kicker="Top shows" items={d.topShows.slice(0, 7)} tone="surface" />}
      {d.topMovies.length > 0 && <MiniList kicker="Top movies" items={d.topMovies.slice(0, 7)} tone="nori" />}
      {d.topGenres[0] && (
        <BentoCell span="2x1" tone="surface" kicker="Top genre">
          <p className="truncate font-bento text-2xl uppercase leading-[.9]">{d.topGenres[0].name}</p>
          <div className="bento-chopstick" style={{ "--p": 1 } as CSSProperties} />
        </BentoCell>
      )}
      <StatCell span="1x1" tone="plum" kicker="Rewatch" value={d.rewatches.count} index={7} />
      <OnigiriCell done />
    </BentoGrid>
  );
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
  const slide = slides[i];

  return (
    <div className="flex w-full items-center justify-center gap-6">
      <button aria-label="Previous slide" onClick={prev} className="hidden h-12 w-12 items-center justify-center rounded-full bg-bento-ink-2 transition-colors duration-150 hover:bg-bento-nori sm:flex"><ChevronLeft /></button>
      <div
        className="relative h-dvh w-full overflow-hidden bg-bento-ink sm:aspect-[9/16] sm:h-[min(92dvh,860px)] sm:w-auto sm:rounded-[28px] sm:border sm:border-bento-cream/10"
        onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
        onTouchEnd={(e) => { if (touchX === null) return; const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 50) { if (dx < 0) next(); else prev(); } setTouchX(null); }}
      >
        <div className="absolute inset-x-3 top-3 z-30 flex gap-1">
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
        <div className="absolute right-2 top-6 z-30 flex gap-1">
          <button aria-label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)} className="rounded-full p-2 transition-colors duration-150 hover:bg-bento-cream/10">{paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}</button>
          <button aria-label="Close bento" onClick={onClose} className="rounded-full p-2 transition-colors duration-150 hover:bg-bento-cream/10"><X className="h-5 w-5" /></button>
        </div>
        <button aria-label="Previous" className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-default" onClick={prev} />
        <button aria-label="Next" className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-default" onClick={next} />
        <div key={slide.key} className="pointer-events-none relative z-20 flex h-full flex-col overflow-hidden px-3 pb-4 pt-16 sm:px-4 [&_button]:pointer-events-auto">
          {slide.content}
        </div>
      </div>
      <button aria-label="Next slide" onClick={next} className="hidden h-12 w-12 items-center justify-center rounded-full bg-bento-ink-2 transition-colors duration-150 hover:bg-bento-nori sm:flex"><ChevronRight /></button>
    </div>
  );
}
