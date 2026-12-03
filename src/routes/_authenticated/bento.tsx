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

function TitleCell({ item, rank, span, hero, meta, wide }: { item: BentoTitle; rank: number; span: "2x2" | "1x2" | "1x1" | "2x1"; hero?: boolean; meta: string; wide?: boolean }) {
  const img = wide ? poster(item.backdrop_path ?? item.poster_path, "w780") : poster(item.poster_path);
  return (
    <BentoCell span={span} hero={hero} poster={img} tone="nori">
      <Rank n={rank} className={hero ? "text-6xl" : "text-3xl"} />
      <div className="min-w-0">
        <p className={`line-clamp-2 font-bold leading-tight ${hero ? "text-base" : "text-xs"}`}>{item.title}</p>
        <p className="text-[11px] opacity-70">{meta}</p>
      </div>
    </BentoCell>
  );
}

function TopTitles({ items, metaOf, mirrored }: { items: BentoTitle[]; metaOf: (x: BentoTitle) => string; mirrored?: boolean }) {
  const [a, b, c, d, e] = items;
  return (
    <BentoGrid>
      {a && <TitleCell item={a} rank={1} span={mirrored ? "2x1" : "2x2"} hero meta={metaOf(a)} wide={mirrored} />}
      {b && <TitleCell item={b} rank={2} span={mirrored ? "2x2" : "1x2"} meta={metaOf(b)} />}
      {c && <TitleCell item={c} rank={3} span="1x1" meta={metaOf(c)} />}
      {d && <TitleCell item={d} rank={4} span="1x1" meta={metaOf(d)} />}
      {e && <TitleCell item={e} rank={5} span="2x1" meta={metaOf(e)} wide />}
      <OnigiriCell />
    </BentoGrid>
  );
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
      <BentoCell span="1x2" poster={poster(d.topShows[0]?.poster_path ?? d.topMovies[0]?.poster_path)} kicker="#1" />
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
      <Headline kicker="In that time you could have" title="Done all this" />
      <BentoGrid>
        {comps.map((c, i) => {
          const I = ICONS[c.icon];
          return (
            <BentoCell key={c.text} span={i === 0 ? "4x2" : "4x1"} hero={i === 0} tone={i === 0 ? "matcha" : i === 1 ? "surface" : "nori"}>
              <I className={i === 0 ? "h-10 w-10" : "h-6 w-6"} />
              <p className={`font-semibold leading-snug ${i === 0 ? "text-xl" : "text-sm"}`}>{c.text}</p>
            </BentoCell>
          );
        })}
      </BentoGrid>
    </>
  ) });

  if (d.topShows.length) s.push({ key: "shows", content: (
    <>
      <Headline kicker={`${fmt(d.episodes)} episodes · ${d.showsCount} shows`} title="Top 5 shows" />
      <TopTitles items={d.topShows} metaOf={(x) => `${x.count} eps · ${Math.round(x.minutes / 60)}h`} />
    </>
  ) });
  if (d.topMovies.length) s.push({ key: "movies", content: (
    <>
      <Headline kicker={`${fmt(d.movies)} movies watched`} title="Top 5 movies" />
      <TopTitles mirrored items={d.topMovies} metaOf={(x) => (x.count > 1 ? `${x.count}× watched` : `${x.minutes} min`)} />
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
            <p className="text-sm font-semibold">{fmt(Math.round(d.topGenres[0].minutes / 60))} hours</p>
          </BentoCell>
          {d.topGenres.slice(1).map((g, i) => (
            <BentoCell key={g.name} span="2x1" tone={i % 2 ? "nori" : "surface"}>
              <div className="flex items-baseline gap-2"><Rank n={i + 2} className="text-2xl" /><span className="truncate text-sm font-bold">{g.name}</span></div>
              <div className="bento-chopstick" style={{ "--p": g.minutes / max, "--accent": "var(--bento-salmon)" } as CSSProperties} />
            </BentoCell>
          ))}
        </BentoGrid>
      </>
    ) });
  }

  if (d.rewatches.count > 0) {
    const [top, ...rest] = d.rewatches.top;
    s.push({ key: "rewatch", content: (
      <>
        <Headline kicker="Comfort food" title="Rewatches" />
        <BentoGrid>
          <StatCell hero span="2x2" tone="plum" kicker="Second helpings" value={d.rewatches.count} unit="×" label={`${fmt(Math.round(d.rewatches.minutes / 60))} hours again`} />
          {top && (
            <BentoCell span="2x2" poster={poster(top.poster_path)}>
              <Rank n={1} className="text-5xl" />
              <div><p className="line-clamp-2 text-sm font-bold leading-tight">{top.title}</p><p className="text-[11px] opacity-70">{top.times}×{top.parts > 1 ? ` · ${top.parts} films` : ""}</p></div>
            </BentoCell>
          )}
          {rest.map((r, i) => (
            <BentoCell key={r.key} span="1x1" poster={poster(r.poster_path, "w342")}>
              <Rank n={i + 2} className="text-2xl" />
              <p className="truncate text-[10px] font-bold">{r.times}× {r.title}</p>
            </BentoCell>
          ))}
        </BentoGrid>
      </>
    ) });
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
    <BentoCell span="2x2" tone={tone} kicker={kicker} className="justify-start gap-1.5">
      <ol className="space-y-1">
        {items.map((x, i) => (
          <li key={x.tmdb_id} className="flex min-w-0 items-center gap-1.5">
            <Rank n={i + 1} className="w-5 shrink-0 text-sm" />
            <span className="min-w-0 truncate text-[11px] font-semibold">{x.title}</span>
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
      <BentoCell span="2x2" hero tone="salmon" kicker={`My ${d.year} bento`} className="items-start">
        {me?.avatar_url ? (
          <img src={me.avatar_url} alt="" className="aspect-square w-1/2 rounded-full border-2 border-bento-ink object-cover" />
        ) : (
          <span className="flex aspect-square w-1/2 items-center justify-center rounded-full bg-bento-ink font-bento text-3xl text-bento-cream">{name.slice(0, 1).toUpperCase()}</span>
        )}
        <div className="min-w-0 max-w-full">
          <p className="truncate font-bento text-2xl uppercase leading-[.9]">{name}</p>
          <p className="truncate text-xs font-semibold">@{me?.username}</p>
        </div>
      </BentoCell>
      <StatCell span="2x1" tone="tamago" kicker="Hours" value={hours} index={1} />
      <StatCell span="1x1" kicker="Episodes" value={d.episodes} index={2} />
      <StatCell span="1x1" tone="nori" kicker="Movies" value={d.movies} index={3} />
      {d.topShows.length > 0 && <MiniList kicker="Top shows" items={d.topShows} tone="surface" />}
      {d.topMovies.length > 0 && <MiniList kicker="Top movies" items={d.topMovies} tone="nori" />}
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
        <div key={slide.key} className="pointer-events-none relative z-0 flex h-full flex-col justify-center overflow-hidden px-3 pb-6 pt-16 [&_button]:pointer-events-auto">
          {slide.content}
        </div>
      </div>
      <button aria-label="Next slide" onClick={next} className="hidden h-12 w-12 items-center justify-center rounded-full bg-bento-ink-2 transition-colors duration-150 hover:bg-bento-nori sm:flex"><ChevronRight /></button>
    </div>
  );
}
