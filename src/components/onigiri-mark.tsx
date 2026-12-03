import { useId } from "react";

/** Shared silhouette for the Bento mascot and personal ratings. */
export function OnigiriMark({ className = "", loading = false, done = false, fill }: { className?: string; loading?: boolean; done?: boolean; fill?: "empty" | "half" | "full" }) {
  const id = useId();
  const body = "M50 8 C58 8 62 14 66 21 L90 66 C96 78 90 92 76 92 L24 92 C10 92 4 78 10 66 L34 21 C38 14 42 8 50 8 Z";
  const mono = fill !== undefined;
  return (
    <svg viewBox="0 0 100 100" className={`${loading ? "bento-loading" : ""} ${className}`} aria-hidden="true" focusable="false">
      <defs><clipPath id={id}><rect width={fill === "half" ? 50 : 100} height="100" /></clipPath></defs>
      <path d={body} fill={mono ? "none" : "var(--bento-cream)"} stroke={mono ? "currentColor" : "none"} strokeWidth="4" />
      {mono && fill !== "empty" && <path d={body} fill="currentColor" clipPath={`url(#${id})`} />}
      <rect x="22" y="64" width="56" height="28" rx="4" fill={mono ? "currentColor" : "var(--bento-nori)"} opacity={mono ? .5 : 1} />
      <rect className="bento-nori-fill" x="22" y="64" width="56" height="28" rx="4" fill="var(--bento-matcha)" opacity={loading ? .6 : 0} />
      <g stroke={mono && fill === "full" ? "var(--background)" : mono ? "currentColor" : "var(--bento-ink)"} strokeWidth="4" strokeLinecap="round" fill="none">
        {done ? <><path d="M36 50 q4 -6 8 0" /><path d="M56 50 q4 -6 8 0" /></> : <><path d="M40 46v3" /><path d="M60 46v3" /></>}
      </g>
      {!mono && <><circle cx="31" cy="56" r="3.5" fill="var(--bento-salmon)" /><circle cx="69" cy="56" r="3.5" fill="var(--bento-salmon)" /></>}
    </svg>
  );
}