import { Children, createContext, isValidElement, useContext, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

export type Span = "1x1" | "2x1" | "1x2" | "2x2" | "4x1" | "4x2" | "3x1" | "2x3" | "4x3";
export type Tone = "surface" | "nori" | "cream" | "salmon" | "tamago" | "plum" | "matcha";

const SPAN: Record<Span, string> = {
  "1x1": "col-span-1 row-span-1",
  "2x1": "col-span-2 row-span-1",
  "1x2": "col-span-1 row-span-2",
  "2x2": "col-span-2 row-span-2",
  "3x1": "col-span-3 row-span-1",
  "4x1": "col-span-4 row-span-1",
  "4x2": "col-span-4 row-span-2",
  "2x3": "col-span-2 row-span-3",
  "4x3": "col-span-4 row-span-3",
};
const TONE: Record<Tone, string> = {
  surface: "bg-bento-ink-2 text-bento-cream",
  nori: "bg-bento-nori text-bento-cream",
  cream: "bg-bento-cream text-bento-ink",
  salmon: "bg-bento-salmon text-bento-ink",
  tamago: "bg-bento-tamago text-bento-ink",
  plum: "bg-bento-plum text-bento-cream",
  matcha: "bg-bento-matcha text-bento-ink",
};

const IndexCtx = createContext(0);

export function BentoGrid({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`@container min-h-0 flex-1 ${className}`}>
      <div className="grid h-full grid-flow-dense grid-cols-4 gap-(--bento-gutter)" style={{ gridAutoRows: "minmax(0, 1fr)" }}>
        {Children.map(children, (child, i) =>
          isValidElement(child) ? <IndexCtx.Provider value={i}>{child}</IndexCtx.Provider> : child,
        )}
      </div>
    </div>
  );
}

export function BentoCell({
  span = "1x1", tone = "surface", hero = false, poster, kicker, className = "", children,
}: {
  span?: Span; tone?: Tone; hero?: boolean; poster?: string | null; kicker?: string; className?: string; children?: ReactNode;
}) {
  const i = useContext(IndexCtx);
  const style = { "--i": i } as CSSProperties;
  return (
    <div
      className={[
        "bento-cell relative flex min-h-0 min-w-0 flex-col justify-between overflow-hidden p-4 font-bento-sans @[22rem]:p-5",
        hero ? "rounded-[28px]" : "rounded-[20px]",
        SPAN[span],
        poster ? "bg-bento-ink-2 text-bento-cream" : `${TONE[tone]} bento-rice`,
        className,
      ].join(" ")}
      style={style}
    >
      {poster && (
        <>
          <img src={poster} alt="" aria-hidden="true" decoding="async" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-xl" />
          <img src={poster} alt="" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
          <span className="absolute inset-0 bg-linear-to-t from-bento-ink/95 via-bento-ink/20 to-bento-ink/40" />
        </>
      )}
      {kicker && <span className="relative z-10 text-[11px] font-bold uppercase tracking-[0.18em] opacity-70">{kicker}</span>}
      {poster ? <div className="relative z-10 flex flex-1 flex-col justify-between gap-2 [text-shadow:0_1px_8px_var(--bento-ink)]">{children}</div> : children}
    </div>
  );
}

export function useCountUp(to: number, duration = 900, delay = 0) {
  const [v, setV] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(to); return; }
    const t0 = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(Math.max((now - t0) / duration, 0), 1);
      setV(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [to, duration, delay]);
  return v;
}

export function StatCell({
  value, unit, label, kicker, span = "2x1", tone = "surface", hero = false, progress, accent, index = 0,
}: {
  value: number; unit?: string; label?: string; kicker?: string; span?: Span; tone?: Tone; hero?: boolean;
  progress?: number; accent?: string; index?: number;
}) {
  const n = useCountUp(value, 900, index * 40);
  return (
    <BentoCell span={span} tone={tone} hero={hero} kicker={kicker}>
      <div className="flex items-baseline gap-1.5">
        <span
          className="font-bento tabular-nums leading-[.85]"
          style={{ fontSize: hero ? "clamp(3.5rem, 20cqw, 8.75rem)" : span === "1x1" ? "clamp(1.5rem, 8cqw, 3rem)" : "clamp(2.25rem, 11cqw, 5rem)" }}
        >
          {n.toLocaleString("en-US")}
        </span>
        {unit && <span className="text-sm font-semibold opacity-70">{unit}</span>}
      </div>
      {(label || progress !== undefined) && (
        <div>
          {label && <p className="text-[13px] font-semibold leading-tight">{label}</p>}
          {progress !== undefined && (
            <div className="bento-chopstick mt-2" style={{ "--p": Math.min(1, Math.max(0, progress)), "--accent": accent } as CSSProperties} />
          )}
        </div>
      )}
    </BentoCell>
  );
}

export function Onigiri({ className = "", loading = false, done = false }: { className?: string; loading?: boolean; done?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className={`${loading ? "bento-loading" : ""} ${className}`} aria-hidden="true">
      <path d="M50 8 C58 8 62 14 66 21 L90 66 C96 78 90 92 76 92 L24 92 C10 92 4 78 10 66 L34 21 C38 14 42 8 50 8 Z" fill="var(--bento-cream)" />
      <rect x="22" y="64" width="56" height="28" rx="4" fill="var(--bento-nori)" />
      <rect className="bento-nori-fill" x="22" y="64" width="56" height="28" rx="4" fill="var(--bento-matcha)" opacity={loading ? 0.6 : 0} />
      {done ? (
        <>
          <path d="M36 50 q4 -6 8 0" stroke="var(--bento-ink)" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M56 50 q4 -6 8 0" stroke="var(--bento-ink)" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="40" cy="48" r="3.5" fill="var(--bento-ink)" />
          <circle cx="60" cy="48" r="3.5" fill="var(--bento-ink)" />
        </>
      )}
      <circle cx="31" cy="56" r="3.5" fill="var(--bento-salmon)" />
      <circle cx="69" cy="56" r="3.5" fill="var(--bento-salmon)" />
    </svg>
  );
}

export function OnigiriCell({ done = false }: { done?: boolean }) {
  return (
    <BentoCell tone="nori" className="items-center justify-center">
      <Onigiri done={done} className="h-full max-h-24 w-full" />
    </BentoCell>
  );
}
