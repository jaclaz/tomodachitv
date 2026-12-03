import { Link } from "@tanstack/react-router";
import { Repeat2 } from "lucide-react";
import { Onigiri } from "@/components/bento-grid";
import { latestBentoYear } from "@/lib/bento-calendar";

export function BentoCard({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const year = latestBentoYear();
  return (
    <Link
      to="/bento"
      onClick={() => onNavigate?.()}
      className={`group grid font-bento-sans transition-transform duration-200 ease-out hover:scale-[1.01] ${compact ? "grid-cols-[1fr_auto] gap-1.5" : "grid-cols-[1fr_auto] gap-2 sm:grid-cols-[2fr_1fr_1fr]"}`}
    >
      <div className={`flex flex-col justify-between rounded-[20px] bg-bento-gradient text-bento-cream ${compact ? "p-3.5" : "rounded-[24px] p-5 sm:row-span-2 sm:rounded-[28px] sm:p-7"}`}>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em]">Tomodachi Bento</p>
        <p className={`font-bento leading-[.85] ${compact ? "mt-1 text-4xl" : "mt-2 text-6xl sm:mt-3 sm:text-8xl"}`}>{year}</p>
        {!compact && <p className="mt-2 text-sm font-semibold">Your year in shows & movies is packed and ready.</p>}
      </div>
      <div className={`flex items-center justify-center rounded-[20px] bg-bento-tamago ${compact ? "w-16 p-2" : "w-24 p-3 sm:w-auto"}`}>
        <Onigiri className={compact ? "h-10 w-10" : "h-16 w-16"} />
      </div>
      {!compact && (
        <>
          <div className="bento-rice hidden flex-col justify-between sm:flex rounded-[20px] bg-bento-salmon p-4 text-bento-ink">
            <Repeat2 className="h-7 w-7" aria-hidden /><p className="text-[11px] font-bold uppercase tracking-[0.18em]">Rewatches</p>
          </div>
          <div className="col-span-2 flex items-center justify-between rounded-[20px] bg-bento-cream px-5 py-3.5 text-bento-ink">
            <span className="text-sm font-semibold">Open your bento</span>
            <span className="font-bento text-2xl transition-transform duration-200 ease-out group-hover:translate-x-1">→</span>
          </div>
        </>
      )}
    </Link>
  );
}
