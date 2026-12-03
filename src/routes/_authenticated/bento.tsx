import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { X, Pause, Play, ChevronLeft, ChevronRight, Gem, Zap, Plane, Orbit, Trophy, BookOpen, Box as BoxIcon } from "lucide-react";

const ICONS = { ring: Gem, bolt: Zap, plane: Plane, orbit: Orbit, ball: Trophy, book: BookOpen, box: BoxIcon } as const;
import { getBento, type BentoData } from "@/lib/bento.functions";
import { getMyProfile } from "@/lib/social.functions";
import { timeBreakdown, timeComparisons } from "@/lib/bento";

export const Route = createFileRoute("/_authenticated/bento")({
  head: () => ({ meta: [{ title: "Tomodachi Bento" }] }),
  component: BentoPage,
});

const IMG = "https://image.tmdb.org/t/p";
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DURATION = 7000;
const fmt = (n: number) => n.toLocaleString("en-US");

type Slide = { key: string; bg: string; content: ReactNode; image?: string | null };

function BentoPage() {
  const navigate = useNavigate();
  const [year, setYear] = useState(new Date().getFullYear());
  const { data, isLoading, isError } = useQuery({
    queryKey: ["bento", year],
    queryFn: () => getBento({ data: { year } }),
  });
  const close = () => navigate({ to: "/" });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-bento-ink">
      {isLoading || !data ? (
        <div className="text-center text-bento-cream">
          <div className="bento-spin mx-auto h-16 w-16 rounded-[38%] bg-bento-gradient" />
          <p className="mt-4 font-display text-lg">{isError ? "Couldn't prepare your bento." : "Packing your bento…"}</p>
          {isError && <button onClick={close} className="mt-4 underline">Back home</button>}
        </div>
      ) : (
        <Stories key={year} data={data} onClose={close} onYear={setYear} />
      )}
    </div>
  );
}

function buildSlides(d: BentoData, onYear: (y: number) => void): Slide[] {
  const t = timeBreakdown(d.totalMinutes);
  const comps = timeComparisons(d.totalMinutes);
  const s: Slide[] = [];
  s.push({
    key: "intro", bg: "bg-bento-gradient",
    content: (
      <div className="flex h-full flex-col justify-between">
        <p className="bento-rise text-sm font-bold uppercase tracking-[0.3em]">Tomodachi Bento</p>
        <div>
          <p className="bento-rise font-display text-[7rem] font-black leading-none sm:text-[9rem]">{d.year}</p>
          <p className="bento-pop mt-4 text-2xl font-bold" style={{ animationDelay: ".2s" }}>You watched. We packed it into a bento.</p>
        </div>
        <div className="relative z-20 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
          {d.years.slice(0, 6).map((y) => (
            <button key={y} onClick={() => onYear(y)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${y === d.year ? "bg-bento-cream text-bento-ink" : "bg-bento-ink/30"}`}>{y}</button>
          ))}
        </div>
      </div>
    ),
  });
  if (d.totalMinutes === 0) {
    s.push({ key: "empty", bg: "bg-bento-violet", content: (
      <Center><p className="font-display text-4xl font-black">Your bento for {d.year} is still empty.</p><p className="mt-4 text-lg">Mark episodes and movies as watched, or import your history, and come back!</p></Center>
    ) });
    return s;
  }
  s.push({ key: "time", bg: "bg-bento-ink", content: (
    <Center>
      <p className="text-lg font-bold text-bento-lime">This year you spent</p>
      <p className="bento-pop font-display text-7xl font-black text-bento-pink sm:text-8xl"><CountUp value={Math.round(t.hours)} /></p>
      <p className="text-2xl font-bold">hours watching</p>
      <div className="mt-8 grid grid-cols-3 gap-3">
        {[[fmt(t.minutes), "minutes"], [String(t.days), "days"], [String(t.months), "months"]].map(([v, l], i) => (
          <div key={l} className="bento-pop rounded-2xl bg-bento-violet/60 p-3" style={{ animationDelay: `${0.3 + i * 0.06}s` }}>
            <p className="font-display text-2xl font-black">{v}</p><p className="text-xs uppercase tracking-widest">{l}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-lg">That's <b className="text-bento-lime">{t.percentOfYear}%</b> of your whole year.</p>
      {d.excludedBulk > 0 && <p className="mt-4 max-w-xs text-xs opacity-70">{fmt(d.excludedBulk)} titles logged in bulk (imports or "mark all") without a real date aren't counted.</p>}
    </Center>
  ) });
  if (comps.length) s.push({ key: "comp", bg: "bg-bento-lime text-bento-ink", content: (
    <Center>
      <p className="bento-rise font-display text-4xl font-black">In that time you could have watched…</p>
      <div className="mt-8 space-y-4">
        {comps.map((c, i) => (
          <div key={c.text} className="bento-pop flex items-center gap-4 rounded-2xl bg-bento-ink p-4 text-left text-bento-cream" style={{ animationDelay: `${0.2 + i * 0.06}s` }}>
            {(() => { const I = ICONS[c.icon]; return <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-bento-lime text-bento-ink"><I className="h-6 w-6" /></span>; })()}<span className="text-lg font-bold">{c.text}</span>
          </div>
        ))}
      </div>
    </Center>
  ) });
  if (d.topShows.length) s.push({ key: "shows", bg: "bg-bento-pink", image: d.topShows[0].backdrop_path, content: (
    <TopList kicker="Your top shows" sub={`${fmt(d.episodes)} episodes across ${d.showsCount} shows`} items={d.topShows.map((x) => ({ ...x, meta: `${x.count} eps · ${Math.round(x.minutes / 60)}h` }))} />
  ) });
  if (d.topMovies.length) s.push({ key: "movies", bg: "bg-bento-orange", image: d.topMovies[0].backdrop_path, content: (
    <TopList kicker="Your top movies" sub={`${fmt(d.movies)} movies watched`} items={d.topMovies.map((x) => ({ ...x, meta: x.count > 1 ? `${x.count}× watched` : `${Math.round(x.minutes)} min` }))} />
  ) });
  if (d.topGenres.length) s.push({ key: "genres", bg: "bg-bento-cream text-bento-ink", content: (
    <div className="flex h-full flex-col justify-center">
      <p className="bento-rise text-lg font-bold">My top genres</p>
      <ol className="mt-6 space-y-3">
        {d.topGenres.map((g, i) => (
          <li key={g.name} className="bento-pop flex items-baseline gap-4" style={{ animationDelay: `${i * 0.06}s` }}>
            <span className="font-display text-3xl font-black">{i + 1}</span>
            <span className={`rounded-md bg-bento-ink px-3 py-1 font-display font-black text-bento-cream ${i === 0 ? "text-5xl" : "text-3xl"}`}>{g.name}</span>
          </li>
        ))}
      </ol>
    </div>
  ) });
  if (d.rewatches.count > 0) s.push({ key: "rewatch", bg: "bg-bento-ink", content: (
    <Center>
      <p className="bento-rise text-lg font-bold text-bento-lime">Some stories deserve a second round</p>
      <p className="bento-pop font-display text-8xl font-black text-bento-orange"><CountUp value={d.rewatches.count} /></p>
      <p className="text-2xl font-bold">rewatches · {fmt(Math.round(d.rewatches.minutes / 60))}h</p>
      <div className="mt-8 flex justify-center gap-2">
        {d.rewatches.top.map((r, i) => (
          <div key={r.key} className="bento-pop w-[4.5rem] sm:w-20" style={{ animationDelay: `${0.25 + i * 0.06}s` }}>
            {r.poster_path ? <img src={`${IMG}/w185${r.poster_path}`} alt="" className="aspect-[2/3] w-full rounded-xl object-cover" /> : <div className="aspect-[2/3] rounded-xl bg-bento-violet" />}
            <p className="mt-2 truncate text-xs font-bold">{r.title}</p>
            <p className="text-xs opacity-70">{r.times}×{r.parts > 1 ? ` · ${r.parts} films` : ""}</p>
          </div>
        ))}
      </div>
    </Center>
  ) });
  if (d.topMonth || d.topDay) s.push({ key: "peak", bg: "bg-bento-violet", content: (
    <Center>
      {d.topMonth && <>
        <p className="text-lg font-bold text-bento-lime">Your busiest month</p>
        <p className="bento-rise font-display text-6xl font-black">{MONTHS[d.topMonth.month]}</p>
        <p className="mt-2 text-lg">{fmt(Math.round(d.topMonth.minutes / 60))} hours on screen</p>
      </>}
      {d.topDay && <div className="bento-pop mt-10 rounded-2xl bg-bento-ink/40 p-5" style={{ animationDelay: ".3s" }}>
        <p className="text-sm font-bold uppercase tracking-widest">Biggest binge day</p>
        <p className="mt-1 font-display text-3xl font-black">{new Date(d.topDay.date).toLocaleDateString("en-US", { month: "long", day: "numeric" })}</p>
        <p className="mt-1">{fmt(d.topDay.minutes)} minutes{d.topDay.episodes ? ` · ${d.topDay.episodes} episodes` : ""}</p>
      </div>}
    </Center>
  ) });
  s.push({ key: "summary", bg: "bg-bento-gradient", content: <Summary d={d} hours={Math.round(t.hours)} /> });
  return s;
}

function Summary({ d, hours }: { d: BentoData; hours: number }) {
  const { data: me } = useQuery({ queryKey: ["me"], queryFn: () => getMyProfile() });
  const List = ({ label, items }: { label: string; items: { tmdb_id: number; title: string; poster_path: string | null }[] }) => (
    <div className="bento-pop min-w-0 rounded-2xl bg-bento-ink/55 p-3">
      <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">{label}</p>
      <ol className="mt-2 space-y-1.5">
        {items.map((x, i) => (
          <li key={x.tmdb_id} className="flex min-w-0 items-center gap-2">
            <span className="w-3 shrink-0 font-display text-xs font-black">{i + 1}</span>
            {x.poster_path ? <img src={`${IMG}/w92${x.poster_path}`} alt="" className="h-9 w-6 shrink-0 rounded object-cover" /> : <span className="h-9 w-6 shrink-0 rounded bg-bento-violet" />}
            <span className="min-w-0 truncate text-xs font-bold">{x.title}</span>
          </li>
        ))}
      </ol>
    </div>
  );
  return (
    <div className="flex h-full flex-col justify-center gap-2.5">
      <div className="bento-rise flex items-center gap-3">
        {me?.avatar_url ? <img src={me.avatar_url} alt="" className="h-12 w-12 rounded-full border-2 border-bento-cream object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bento-ink font-display font-black">{(me?.display_name ?? me?.username ?? "?").slice(0, 1).toUpperCase()}</span>}
        <div className="min-w-0"><p className="truncate font-display text-lg font-black leading-tight">{me?.display_name ?? me?.username}</p><p className="truncate text-xs opacity-80">@{me?.username} · My {d.year} bento</p></div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Box className="bg-bento-ink text-bento-cream" label="Hours" value={fmt(hours)} small />
        <Box className="bg-bento-lime text-bento-ink" label="Episodes" value={fmt(d.episodes)} small />
        <Box className="bg-bento-cream text-bento-ink" label="Movies" value={fmt(d.movies)} small />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {d.topShows.length > 0 && <List label="Top shows" items={d.topShows} />}
        {d.topMovies.length > 0 && <List label="Top movies" items={d.topMovies} />}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {d.topGenres[0] && <Box className="bg-bento-ink/55" label="Top genre" value={d.topGenres[0].name} small />}
        {d.rewatches.count > 0 && <Box className="bg-bento-orange text-bento-ink" label="Rewatches" value={fmt(d.rewatches.count)} small />}
      </div>
      <p className="text-center text-xs font-bold">tomodachitv.lovable.app</p>
    </div>
  );
}

function PosterBox({ label, item }: { label: string; item: { title: string; poster_path: string | null } }) {
  return (
    <div className="bento-pop flex min-w-0 gap-3 rounded-2xl bg-bento-ink/50 p-3">
      {item.poster_path && <img src={`${IMG}/w154${item.poster_path}`} alt="" className="h-20 w-14 shrink-0 rounded-lg object-cover" />}
      <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-widest opacity-80">{label}</p><p className="line-clamp-3 font-display text-base font-black leading-tight">{item.title}</p></div>
    </div>
  );
}
function Box({ label, value, className, small }: { label: string; value: string; className?: string; small?: boolean }) {
  return <div className={`bento-pop rounded-2xl p-4 ${className ?? ""}`}><p className="text-xs font-bold uppercase tracking-widest opacity-80">{label}</p><p className={`truncate font-display font-black ${small ? "text-2xl" : "text-4xl"}`}>{/^[\d,]+$/.test(value) ? <CountUp value={Number(value.replace(/,/g, ""))} /> : value}</p></div>;
}
function Center({ children }: { children: ReactNode }) {
  return <div className="flex h-full flex-col items-center justify-center text-center">{children}</div>;
}
function TopList({ kicker, sub, items }: { kicker: string; sub: string; items: { tmdb_id: number; title: string; poster_path: string | null; meta: string }[] }) {
  const [first, ...rest] = items;
  return (
    <div className="flex h-full flex-col justify-center">
      <p className="bento-rise text-lg font-bold">{kicker}</p>
      <div className="bento-flip mt-4 flex items-end gap-4">
        {first.poster_path && <img src={`${IMG}/w342${first.poster_path}`} alt="" className="w-32 rotate-[-4deg] rounded-xl shadow-2xl sm:w-40" />}
        <div className="min-w-0"><p className="font-display text-5xl font-black">1</p><p className="font-display text-2xl font-black leading-tight">{first.title}</p><p className="text-sm opacity-90">{first.meta}</p></div>
      </div>
      <ol className="mt-6 space-y-2">
        {rest.map((x, i) => (
          <li key={x.tmdb_id} className="bento-pop flex items-center gap-3 rounded-xl bg-bento-ink/35 p-2" style={{ animationDelay: `${0.3 + i * 0.06}s` }}>
            <span className="w-6 text-center font-display text-xl font-black">{i + 2}</span>
            {x.poster_path && <img src={`${IMG}/w92${x.poster_path}`} alt="" className="h-12 w-8 rounded object-cover" />}
            <span className="min-w-0 flex-1 truncate font-bold">{x.title}</span>
            <span className="shrink-0 text-xs opacity-90">{x.meta}</span>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm font-medium">{sub}</p>
    </div>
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
      <button aria-label="Previous slide" onClick={prev} className="hidden h-12 w-12 items-center justify-center rounded-full bg-bento-cream/10 text-bento-cream hover:bg-bento-cream/20 sm:flex"><ChevronLeft /></button>
      <div
        className={`relative h-dvh w-full overflow-hidden text-bento-cream sm:h-[min(90dvh,820px)] sm:w-auto sm:aspect-[9/16] sm:rounded-3xl ${slide.bg}`}
        onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
        onTouchEnd={(e) => { if (touchX === null) return; const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 50) { if (dx < 0) next(); else prev(); } setTouchX(null); }}
      >
        {slide.image && <img src={`${IMG}/w780${slide.image}`} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-sm" />}
        <div className="bento-spin pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-[38%] border-[18px] border-current opacity-10" />
        <div className="bento-drift pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-current opacity-[0.07]" />
        <div className="bento-drift pointer-events-none absolute bottom-1/3 right-6 h-16 w-16 rotate-12 rounded-2xl border-4 border-current opacity-10" style={{ animationDelay: "-3s" }} />
        <div className="absolute inset-x-3 top-3 z-30 flex gap-1">
          {slides.map((s, idx) => (
            <div key={s.key} className="h-1 flex-1 overflow-hidden rounded-full bg-current/25">
              <div
                key={`${s.key}-${i}-${paused}`}
                className="h-full origin-left bg-current"
                style={idx < i || (idx === i && last) ? {} : idx === i ? { animation: `bento-progress ${DURATION}ms linear both`, animationPlayState: paused ? "paused" : "running" } : { transform: "scaleX(0)" }}
              />
            </div>
          ))}
        </div>
        <div className="absolute right-3 top-6 z-30 flex gap-1">
          <button aria-label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)} className="rounded-full p-2 hover:bg-current/10">{paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}</button>
          <button aria-label="Close bento" onClick={onClose} className="rounded-full p-2 hover:bg-current/10"><X className="h-5 w-5" /></button>
        </div>
        <button aria-label="Previous" className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-default" onClick={prev} />
        <button aria-label="Next" className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-default" onClick={next} />
        <div key={slide.key} className="bento-enter pointer-events-none relative z-0 h-full px-7 pb-10 pt-16 [&_button]:pointer-events-auto">
          {slide.content}
        </div>
      </div>
      <button aria-label="Next slide" onClick={next} className="hidden h-12 w-12 items-center justify-center rounded-full bg-bento-cream/10 text-bento-cream hover:bg-bento-cream/20 sm:flex"><ChevronRight /></button>
    </div>
  );
}

function CountUp({ value }: { value: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(value); return; }
    let raf = 0; const start = performance.now(); const dur = 1400;
    const tick = (now: number) => { const p = Math.min(1, (now - start) / dur); setV(Math.round(value * (1 - Math.pow(1 - p, 4)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{fmt(v)}</>;
}
