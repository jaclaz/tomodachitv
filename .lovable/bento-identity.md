# Tomodachi Bento: visual identity

## 1. Grid system

| Rule | Value |
|---|---|
| Base | 4 columns, square 1×1 unit |
| Gutter | `10px` (range 8–12; mobile 8, desktop 12) |
| Spans | `1x1` · `2x1` · `1x2` · `2x2` (cols × rows) |
| Radius | `20px` standard · `28px` hero |
| Hero | exactly **one** per screen, always `2x2` or `2x1`, always the only cell with a huge number or a poster |
| Desktop | same cells, 8 columns (two lunchboxes side by side), same spans |
| Accents | `data-accent` on the grid caps at 3 hues; the rest stays ink/cream/nori |

Rows are derived from the container width, so 1×1 is always square:
`row = (100cqw − 3·gutter) / 4`.

## 2. Palette (oklch)

| Token | oklch | Role |
|---|---|---|
| `ink` | `0.17 0.012 60` | page background |
| `ink-2` | `0.22 0.014 60` | default compartment |
| `nori` | `0.24 0.03 160` | green-black compartment, dividers |
| `cream` | `0.95 0.025 85` | text, light compartment |
| `salmon` | `0.76 0.12 40` | accent: warm/hero |
| `tamago` | `0.86 0.15 90` | accent: numbers, highlights |
| `plum` | `0.52 0.19 22` | accent: rewatches, alerts |
| `matcha` | `0.82 0.17 125` | accent: progress, success |

Gradients: only analogous warm ones (salmon→tamago, tamago→matcha). Never purple→blue.

## 3. Typography

- **Display:** Anton (heavy condensed), 90–140px, `line-height: .85`, tabular numerals, for stats only.
- **Labels:** Hanken Grotesk 400/600, 13–15px.
- **Kickers:** Hanken Grotesk 700, 11px, `uppercase`, `tracking: .18em`, accent or 60% cream.

## 4. Tokens: CSS variables

```css
@import url("https://fonts.googleapis.com/css2?family=Anton&family=Hanken+Grotesk:wght@400;600;700&display=swap");

:root {
  /* color */
  --ink:    oklch(0.17 0.012 60);
  --ink-2:  oklch(0.22 0.014 60);
  --nori:   oklch(0.24 0.03 160);
  --cream:  oklch(0.95 0.025 85);
  --salmon: oklch(0.76 0.12 40);
  --tamago: oklch(0.86 0.15 90);
  --plum:   oklch(0.52 0.19 22);
  --matcha: oklch(0.82 0.17 125);
  --cream-60: oklch(0.95 0.025 85 / .6);
  --line: oklch(0.95 0.025 85 / .12);

  /* grid */
  --gutter: 10px;
  --radius: 20px;
  --radius-hero: 28px;

  /* type */
  --font-display: "Anton", "Bebas Neue", Impact, sans-serif;
  --font-sans: "Hanken Grotesk", system-ui, sans-serif;

  /* motion */
  --ease-bento: cubic-bezier(.22, .61, .36, 1); /* ease-out, no overshoot */
  --stagger: 40ms;
  --dur: 360ms;
}

@media (min-width: 1024px) { :root { --gutter: 12px; } }

/* ---------- texture ---------- */
.rice {                      /* rice-grain noise */
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='1.4 .9' numOctaves='2' seed='7'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .9  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
  background-blend-mode: soft-light;
}
.sesame {                    /* sesame-dot pattern */
  background-image:
    radial-gradient(ellipse 2px 1.3px at 6px 6px,  var(--line) 98%, transparent),
    radial-gradient(ellipse 2px 1.3px at 19px 17px, var(--line) 98%, transparent);
  background-size: 26px 26px;
}
.partition { border-top: 1px solid var(--line); }       /* thin bento divider */

/* ---------- chopstick progress ---------- */
.chopstick {
  --p: 0;                                   /* 0–1 */
  position: relative; height: 8px; width: 100%;
  background: var(--line);
  clip-path: polygon(0 35%, 100% 0, 100% 100%, 0 65%);   /* tapers like a chopstick */
  border-radius: 999px;
}
.chopstick::after {
  content: ""; position: absolute; inset: 0;
  transform-origin: left; transform: scaleX(var(--p));
  background: var(--accent, var(--matcha));
  transition: transform 500ms var(--ease-bento);
}

/* ---------- motion ---------- */
@keyframes bento-fill {
  from { opacity: 0; transform: scale(.95); }
  to   { opacity: 1; transform: scale(1); }
}
.bento-cell {
  animation: bento-fill var(--dur) var(--ease-bento) both;
  animation-delay: calc(var(--i, 0) * var(--stagger));
}
@media (prefers-reduced-motion: reduce) {
  .bento-cell { animation: none; }
  .chopstick::after { transition: none; }
}
```

## 5. Tailwind v4 `@theme`

```css
@import "tailwindcss";

@theme {
  --color-ink:    oklch(0.17 0.012 60);
  --color-ink-2:  oklch(0.22 0.014 60);
  --color-nori:   oklch(0.24 0.03 160);
  --color-cream:  oklch(0.95 0.025 85);
  --color-salmon: oklch(0.76 0.12 40);
  --color-tamago: oklch(0.86 0.15 90);
  --color-plum:   oklch(0.52 0.19 22);
  --color-matcha: oklch(0.82 0.17 125);

  --font-display: "Anton", "Bebas Neue", Impact, sans-serif;
  --font-sans: "Hanken Grotesk", system-ui, sans-serif;

  --radius-cell: 20px;
  --radius-hero: 28px;
  --spacing-gutter: 10px;

  --text-stat: 7rem;      /* 112px, scale to 90–140 */
  --text-stat--line-height: .85;
  --tracking-kicker: .18em;

  --ease-bento: cubic-bezier(.22, .61, .36, 1);
}
```

## 6. Components

```tsx
// bento.tsx
import { createContext, useContext, useEffect, useRef, useState, Children, isValidElement } from "react";
import type { CSSProperties, ElementType, ReactNode } from "react";

type Span = "1x1" | "2x1" | "1x2" | "2x2";
type Tone = "surface" | "nori" | "cream" | "salmon" | "tamago" | "plum" | "matcha";

const SPAN: Record<Span, string> = {            // static strings so Tailwind sees them
  "1x1": "col-span-1 row-span-1",
  "2x1": "col-span-2 row-span-1",
  "1x2": "col-span-1 row-span-2",
  "2x2": "col-span-2 row-span-2",
};
const TONE: Record<Tone, string> = {
  surface: "bg-ink-2 text-cream",
  nori:    "bg-nori text-cream",
  cream:   "bg-cream text-ink",
  salmon:  "bg-salmon text-ink",
  tamago:  "bg-tamago text-ink",
  plum:    "bg-plum text-cream",
  matcha:  "bg-matcha text-ink",
};
const ACCENT_TONES: Tone[] = ["salmon", "tamago", "plum", "matcha"];

/* ---------- BentoGrid ---------- */
export function BentoGrid({
  children, cols = 4, className = "",
}: { children: ReactNode; cols?: 4 | 8; className?: string }) {
  if (import.meta.env?.DEV) {
    const cells = Children.toArray(children).filter(isValidElement) as any[];
    const heroes = cells.filter(c => c.props.hero).length;
    const accents = new Set(cells.map(c => c.props.tone).filter(t => ACCENT_TONES.includes(t)));
    if (heroes !== 1) console.warn(`BentoGrid: expected 1 hero, found ${heroes}`);
    if (accents.size > 3) console.warn(`BentoGrid: ${accents.size} accents (max 3)`);
  }
  return (
    <div className={`@container ${className}`}>            {/* container for cqw row sizing */}
      <div
        className="grid gap-(--gutter) grid-flow-dense"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridAutoRows: `calc((100cqw - ${cols - 1} * var(--gutter)) / ${cols})`,
        }}
      >
        {Children.map(children, (child, i) =>
          isValidElement(child) ? <IndexCtx.Provider value={i}>{child}</IndexCtx.Provider> : child
        )}
      </div>
    </div>
  );
}
const IndexCtx = createContext(0);

/* ---------- BentoCell ---------- */
export function BentoCell({
  span = "1x1", tone = "surface", hero = false, poster, kicker, as: Tag = "div",
  className = "", children,
}: {
  span?: Span; tone?: Tone; hero?: boolean; poster?: string; kicker?: string;
  as?: ElementType; className?: string; children?: ReactNode;
}) {
  const i = useContext(IndexCtx);
  const posterStyle: CSSProperties | undefined = poster
    ? { backgroundImage: `linear-gradient(to top, oklch(0.17 0.012 60 / .85), transparent 55%), url(${poster})`,
        backgroundSize: "cover", backgroundPosition: "center" }
    : undefined;

  return (
    <Tag
      className={[
        "bento-cell rice sesame relative overflow-hidden p-4 flex flex-col justify-between",
        hero ? "rounded-(--radius-hero)" : "rounded-cell",
        SPAN[span], poster ? "text-cream bg-ink-2" : TONE[tone], className,
      ].join(" ")}
      style={{ "--i": i, ...posterStyle } as CSSProperties}
    >
      {kicker && (
        <span className="font-sans text-[11px] font-bold uppercase tracking-kicker opacity-70">
          {kicker}
        </span>
      )}
      {children}
    </Tag>
  );
}

/* ---------- count-up (no bounce, honours reduced motion) ---------- */
function useCountUp(to: number, duration = 900, delay = 0) {
  const [v, setV] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(to); return; }
    const t0 = performance.now() + delay;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);   // ease-out cubic
    const tick = (now: number) => {
      const t = Math.min(Math.max((now - t0) / duration, 0), 1);
      setV(Math.round(to * ease(t)));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [to, duration, delay]);
  return v;
}

/* ---------- StatCell ---------- */
export function StatCell({
  value, unit, label, kicker, span = "2x1", tone = "surface", hero = false,
  progress, accent = "var(--matcha)", index = 0,
}: {
  value: number; unit?: string; label: string; kicker?: string;
  span?: Span; tone?: Tone; hero?: boolean; progress?: number;
  accent?: string; index?: number;
}) {
  const n = useCountUp(value, 900, index * 40);
  return (
    <BentoCell span={span} tone={tone} hero={hero} kicker={kicker}>
      <div className="flex items-baseline gap-2">
        <span
          className="font-display tabular-nums leading-[.85]"
          style={{ fontSize: hero ? "clamp(5.6rem, 20cqw, 8.75rem)" : "clamp(3.5rem, 11cqw, 5.6rem)" }}
        >
          {n.toLocaleString()}
        </span>
        {unit && <span className="font-sans text-sm font-semibold opacity-70">{unit}</span>}
      </div>
      <div>
        <p className="font-sans text-[13px] font-semibold">{label}</p>
        {progress !== undefined && (
          <div className="chopstick mt-2" style={{ "--p": progress, "--accent": accent } as CSSProperties} />
        )}
      </div>
    </BentoCell>
  );
}
```

Usage example (recap frame 1):

```tsx
<BentoGrid className="w-90">
  <StatCell hero span="2x2" tone="tamago" kicker="Time spent" value={1284} unit="hrs"
            label="That's 53 days of screen" progress={0.73} accent="var(--plum)" />
  <BentoCell poster="/posters/a.jpg" span="1x2" kicker="#1 show" />
  <StatCell span="1x1" kicker="Rewatches" value={14} label="comfort rewatches" tone="plum" />
  <StatCell span="1x1" kicker="Movies" value={96} label="films logged" />
</BentoGrid>
```

## 7. Mockups

### A. Recap story, 9:16 (360×640, 4-col grid, 10px gutter)

Each frame has one hero (★) and ≤3 accents. The onigiri mascot sits in a 1×1 on every frame as a page indicator. Its nori strip is a chopstick progress mark.

| Frame | Layout (4 cols) | Accents |
|---|---|---|
| **1 · Time spent** | `★ 2x2` giant `1,284 hrs` (tamago) · `1x2` poster crop · `1x1` rewatch count (plum) · `1x1` onigiri · `2x1` kicker + "53 days" · `2x1` weekly chopstick bars | tamago, plum, matcha |
| **2 · Top 5 shows** | `★ 2x2` poster #1 edge-to-edge, `01` in Anton · `1x2` poster #2 · `1x1` #3 · `1x1` #4 · `2x1` #5 horizontal poster + title | salmon only |
| **3 · Top 5 movies** | Same skeleton mirrored: `★ 2x1` #1 wide poster · `2x2` #2 · `1x1` ×2 · `2x1` #5 | tamago only |
| **4 · Rewatches** | `★ 2x2` `14×` on plum · `2x1` most-rewatched title · `1x2` poster · `1x1` onigiri · `1x1` "avg 3.2×" | plum, tamago |
| **5 · Summary card** | `★ 2x2` avatar (circular crop inside the cell) + `@handle` + year · `2x1` hrs total (tamago) · `1x1` shows · `1x1` movies · `2x1` top genre w/ chopstick · `1x1` onigiri + share | tamago, salmon, matcha |

Frame 1 map (letters are cells):

```
┌────────┬────────┬────┐
│        │        │ P  │ P = poster 1x2
│   H    │   H    │    │
│        │        ├────┤
│ 1,284  │  hrs   │ R  │ R = rewatches (plum)
├────────┴────────┼────┤
│ 53 days · kicker│ 🍙 │
├─────────────────┴────┤
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬ │ chopstick, matcha
└──────────────────────┘
```

(Hero width is `2x2` on a 4-col grid, so the layout above shows the hero spanning its two columns plus the poster and rewatch cells filling the remaining two.)

### B. Desktop dashboard home (8 cols, 12px gutter, ~1280px)

| Zone | Cells |
|---|---|
| Left rail (cols 1–2) | `2x2` onigiri + "Hi, @handle" · `2x1` search · `2x1` nav partitions with sesame divider |
| Center (cols 3–6) | `★ 4x2`* "Continue watching" poster mosaic · `2x1` this week hrs (tamago) · `2x1` streak chopstick (matcha) · `1x1` ×4 next-up posters |
| Right (cols 7–8) | `2x2` recap teaser (salmon) · `2x1` watchlist count · `1x2` calendar strip · `1x1` rewatch (plum) |

*For desktop only, the hero may extend to `4x2` (a doubled `2x1`). Keep it the only one.

```
┌────┬────┬──────────────┬────┬────┐
│ 🍙 │ 🍙 │ ★ continue   │ R  │ R  │
│    │    │   watching   │ e  │ e  │
├────┴────┤              │ c  │ c  │
│ search  ├──────┬───────┤ a  │ a  │
├─────────┤ hrs  │streak │ p  ├────┤
│  nav    ├──┬──┬┴─┬──┬──┤    │ wl │
│         │p1│p2│p3│p4│  │    │    │
└─────────┴──┴──┴──┴──┴──┴────┴────┘
```

## 8. Mascot (onigiri)

- Rounded triangle (radius ~30%), `cream` body with rice-grain noise, `nori` strip across the lower third, two dot eyes in `ink`, a salmon blush dot on each cheek.
- States: idle (static), loading (the nori strip fills left→right like the chopstick bar), done (eyes shift to arcs `^ ^`). No bounce or wobble.
- Sized to exactly a 1×1 cell. It is never the hero.

## 9. Guardrails

- Poster images use `object-fit: cover` with a bottom ink gradient for legibility; they bleed to the cell edge with no inner padding.
- Anton is for numbers and ranks only, never body copy.
- Count-ups run ≤ 1s and stagger by `index × 40ms` so the numbers land as their cells fill.
- Reduced motion: cells appear instantly, numbers show final values, and the chopstick bar snaps.