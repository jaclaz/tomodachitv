import { Link } from "@tanstack/react-router";
import { Onigiri } from "@/components/bento-grid";
import { latestBentoYear } from "@/lib/bento-calendar";

/** Single compact Bento strip shown in the sidebar. */
export function BentoCard({ onNavigate }: { onNavigate?: () => void }) {
  const year = latestBentoYear();
  return (
    <Link
      to="/bento"
      onClick={() => onNavigate?.()}
      className="group flex items-center gap-2.5 rounded-2xl bg-bento-gradient px-3 py-2 font-bento-sans text-bento-cream transition-transform duration-200 ease-out hover:scale-[1.01]"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-bento-tamago">
        <Onigiri className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[9px] font-bold uppercase tracking-[0.18em] opacity-90">Tomodachi Bento</span>
        <span className="block font-bento text-xl leading-none">{year}</span>
      </span>
      <span className="font-bento text-lg transition-transform duration-200 ease-out group-hover:translate-x-0.5">→</span>
    </Link>
  );
}
