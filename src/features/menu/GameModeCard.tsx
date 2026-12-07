/**
 * Rich, illustrated game-mode feature card for the Main Menu.
 *
 * One component drives both top-level modes (Campaign and Story) so the two
 * cards stay dimensionally identical and share hover/focus/press/active states.
 * Only the palette and the illustration differ, keeping a clear mode identity
 * without duplicating layout logic.
 */

import { useState, type ReactNode } from "react";

export type GameModeVariant = "campaign" | "story";

interface Theme {
  card: string;
  cta: string;
  ctaShadow: string;
  eyebrow: string;
  subtitle: string;
  badge: string;
  focusRing: string;
}

const THEMES: Record<GameModeVariant, Theme> = {
  campaign: {
    card: "bg-[linear-gradient(150deg,#0f5f7a_0%,#2a8aa8_48%,#3f7a52_100%)] border-water/40 shadow-[0_18px_40px_-18px_rgba(15,95,122,0.65)]",
    cta: "bg-water text-white hover:bg-[#0a7ba0]",
    ctaShadow: "shadow-[0_3px_0_0_#055c78]",
    eyebrow: "text-water-soft",
    subtitle: "text-yellow-soft",
    badge: "bg-paper text-[#0f5f7a]",
    focusRing: "focus-visible:outline-water",
  },
  story: {
    card: "bg-[linear-gradient(150deg,#164a32_0%,#246747_52%,#4d8b53_100%)] border-forest-dark/40 shadow-[0_18px_40px_-18px_rgba(22,74,50,0.65)]",
    cta: "bg-yellow text-forest-dark hover:bg-yellow-soft",
    ctaShadow: "shadow-[0_3px_0_0_#b78000]",
    eyebrow: "text-mint",
    subtitle: "text-yellow-soft",
    badge: "bg-yellow text-forest-dark",
    focusRing: "focus-visible:outline-yellow",
  },
};

interface GameModeCardProps {
  variant: GameModeVariant;
  /** Short state chip, e.g. NEW ADVENTURE / IN PROGRESS / COMPLETED. */
  statusLabel: string;
  /** Top eyebrow line, e.g. "Petualangan mandiri · Verdantia". */
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  ctaLabel: string;
  onOpen: () => void;
  /** Original illustrated scene, rendered behind the text. */
  illustration: ReactNode;
  footnote: string;
  /** Extra stat chips shown next to the status badge. */
  stats?: string[];
}

export function GameModeCard({
  variant,
  statusLabel,
  eyebrow,
  title,
  subtitle,
  description,
  ctaLabel,
  onOpen,
  illustration,
  footnote,
  stats = [],
}: GameModeCardProps) {
  const [pressed, setPressed] = useState(false);
  const theme = THEMES[variant];
  const headingId = `mode-card-title-${variant}`;

  return (
    <section
      aria-labelledby={headingId}
      className={`group relative flex flex-col overflow-hidden rounded-card border text-left shadow-card transition-transform duration-200 hover:-translate-y-0.5 ${theme.card}`}
    >
      {/* Illustrated mode preview, full-bleed behind the copy. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-55">
        {illustration}
      </div>

      <div className="relative flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 font-body text-[11px] font-extrabold uppercase tracking-[0.14em] ${theme.badge}`}>
            {statusLabel}
          </span>
          <span className="rounded-full border border-paper/40 px-2.5 py-1 font-body text-[11px] font-extrabold uppercase tracking-[0.14em] text-paper/90">
            {eyebrow}
          </span>
          {stats.map((stat) => (
            <span key={stat} className="rounded-full border border-paper/30 px-2.5 py-1 font-body text-[11px] font-bold text-paper/80">
              {stat}
            </span>
          ))}
        </div>

        <h2 id={headingId} className="mt-3 font-display text-2xl font-bold leading-tight text-paper sm:text-3xl">
          {title}
        </h2>
        <p className={`mt-1 font-body text-base font-bold ${theme.subtitle}`}>{subtitle}</p>
        <p className="mt-2 max-w-md font-body text-sm leading-relaxed text-paper/85">{description}</p>

        <button
          type="button"
          onClick={onOpen}
          onPointerDown={() => setPressed(true)}
          onPointerUp={() => setPressed(false)}
          onPointerLeave={() => setPressed(false)}
          aria-label={`${ctaLabel} — pilih slot simpanan`}
          className={`mt-5 inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-control px-6 py-3 font-body text-base font-extrabold transition-all duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 active:translate-y-[2px] active:shadow-none ${theme.cta} ${theme.ctaShadow} ${theme.focusRing} ${
            pressed ? "translate-y-[2px] shadow-none" : ""
          }`}
          style={{ transform: pressed ? "translateY(2px)" : undefined }}
        >
          {ctaLabel} <span aria-hidden="true">→</span>
        </button>

        <p className="mt-3 font-body text-xs text-paper/70">{footnote}</p>
      </div>
    </section>
  );
}
