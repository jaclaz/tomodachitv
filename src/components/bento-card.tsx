import { Link } from "@tanstack/react-router";
import { Onigiri } from "@/components/bento-grid";

export function BentoCard({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const year = new Date().getFullYear();
  return (
    <Link
      to="/bento"
      onClick={() => onNavigate?.()}
      className={`group grid font-bento-sans transition-transform duration-200 ease-out hover:scale-[1.01] ${compact ? "grid-cols-[1fr_auto] gap-1.5" : "grid-cols-[2fr_1fr_1fr] gap-2"}`}
    >
      <div className={`bento-rice flex flex-col justify-between rounded-[20px] bg-bento-gradient text-bento-ink ${compact ? "p-3" : "row-span-2 rounded-[28px] p-5 sm:p-6"}`}>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em]">Tomodachi Bento</p>
        <p className={`font-bento leading-[.85] ${compact ? "mt-1 text-4xl" : "mt-3 text-7xl sm:text-8xl"}`}>{year}</p>
        {!compact && <p className="mt-2 text-sm font-semibold">Your year in shows & movies is packed and ready.</p>}
      </div>
      <div className={`flex items-center justify-center rounded-[20px] bg-bento-nori ${compact ? "w-16 p-2" : "p-3"}`}>
        <Onigiri className={compact ? "h-10 w-10" : "h-16 w-16"} />
      </div>
      {!compact && (
        <>
          <div className="bento-rice flex items-end rounded-[20px] bg-bento-plum p-3 text-bento-cream">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em]">Rewatches</p>
          </div>
          <div className="bento-sesame col-span-2 flex items-center justify-between rounded-[20px] bg-bento-ink-2 px-4 py-3 text-bento-cream">
            <span className="text-sm font-semibold">Open your bento</span>
            <span className="font-bento text-2xl transition-transform duration-200 ease-out group-hover:translate-x-1">→</span>
          </div>
        </>
      )}
    </Link>
  );
}
