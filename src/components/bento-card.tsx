import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";

export function BentoCard({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const year = new Date().getFullYear();
  return (
    <Link
      to="/bento"
      onClick={() => onNavigate?.()}
      className={`group relative block overflow-hidden rounded-2xl bg-bento-gradient text-bento-cream shadow-lg transition-transform hover:scale-[1.02] ${compact ? "p-4" : "p-6 sm:p-8"}`}
    >
      <div className="bento-spin pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-[40%] bg-bento-lime/70 blur-[2px]" />
      <div className="pointer-events-none absolute -bottom-8 right-16 h-20 w-20 rounded-full bg-bento-ink/40" />
      <div className="relative">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest">
          <Sparkles className="h-3.5 w-3.5" /> Tomodachi Bento
        </p>
        <p className={`font-display font-extrabold leading-none ${compact ? "mt-2 text-3xl" : "mt-3 text-5xl sm:text-6xl"}`}>{year}</p>
        <p className={`${compact ? "mt-1 text-xs" : "mt-2 text-sm sm:text-base"} font-medium`}>
          {compact ? "Your year on screen 🍙" : "Your year in shows & movies is ready. Open your bento 🍙"}
        </p>
      </div>
    </Link>
  );
}
