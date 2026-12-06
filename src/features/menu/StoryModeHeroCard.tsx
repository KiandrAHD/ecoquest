/**
 * Featured Story Mode hero card for the Main Menu.
 * Premium educational-adventure treatment distinct from Mission Mode buttons.
 */

import { useState } from "react";

interface StoryModeHeroCardProps {
  statusLabel: "NEW ADVENTURE" | "STORY IN PROGRESS" | "COMPLETED";
  ctaLabel: string;
  onOpen: () => void;
}

/**
 * Prominent Story Mode feature card. Announces itself as an independent
 * adventure with exploration and characters, and opens slot selection.
 */
export function StoryModeHeroCard({ statusLabel, ctaLabel, onOpen }: StoryModeHeroCardProps) {
  const [pressed, setPressed] = useState(false);

  return (
    <section
      aria-labelledby="story-hero-title"
      className="relative overflow-hidden rounded-card border border-forest-dark/30 bg-[linear-gradient(150deg,#164a32_0%,#246747_52%,#4d8b53_100%)] text-left shadow-[0_18px_40px_-18px_rgba(22,74,50,0.65)]"
    >
      {/* Atmospheric illustrated preview — original SVG, documented placeholder */}
      <svg
        viewBox="0 0 520 150"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
        preserveAspectRatio="xMidYMid slice"
      >
        <circle cx="428" cy="26" r="20" fill="#e5bc50" opacity="0.9" />
        <path d="M0 96 Q130 62 260 88 T520 78 V150 H0 Z" fill="#2f6b36" opacity="0.9" />
        <path d="M0 116 Q150 92 280 106 T520 100 V150 H0 Z" fill="#1f5233" />
        <path d="M0 134 C140 122 320 142 520 126 V150 H0 Z" fill="#3c9ec1" opacity="0.85" />
        <g>
          <rect x="70" y="84" width="8" height="26" rx="2" fill="#5a4634" />
          <circle cx="74" cy="76" r="20" fill="#fffffb" opacity="0.28" />
          <circle cx="74" cy="76" r="14" fill="#e7f1df" opacity="0.55" />
        </g>
        <path d="M180 150 C205 118 235 108 268 114 L252 150 Z" fill="#e6d9b0" opacity="0.75" />
        <path d="M236 92 L272 92 L266 108 L242 108 Z" fill="#8a6a4a" />
        <path d="M232 92 L254 74 L276 92 Z" fill="#7a3f2a" />
      </svg>

      <div className="relative p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-yellow px-2.5 py-1 font-body text-[11px] font-extrabold uppercase tracking-[0.14em] text-forest-dark">
            {statusLabel}
          </span>
          <span className="rounded-full border border-paper/40 px-2.5 py-1 font-body text-[11px] font-extrabold uppercase tracking-[0.14em] text-paper/90">
            Petualangan mandiri · Verdantia
          </span>
        </div>

        <h2 id="story-hero-title" className="mt-3 font-display text-2xl font-bold leading-tight text-paper sm:text-3xl">
          Story Mode
        </h2>
        <p className="mt-1 font-body text-base font-bold text-yellow-soft">Jelajahi dunia di luar misi.</p>
        <p className="mt-2 max-w-md font-body text-sm leading-relaxed text-paper/85">
          Temukan cerita, temui karakter, dan bentuk masa depan Verdantia lewat eksplorasi bebas.
        </p>

        <button
          type="button"
          onClick={onOpen}
          onPointerDown={() => setPressed(true)}
          onPointerUp={() => setPressed(false)}
          onPointerLeave={() => setPressed(false)}
          aria-label={`${ctaLabel} — pilih slot simpanan`}
          className={`mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-yellow px-6 py-3 font-body text-base font-extrabold text-forest-dark shadow-[0_3px_0_0_#b78000] transition-all duration-150 hover:bg-yellow-soft hover:shadow-[0_2px_0_0_#b78000] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-yellow active:translate-y-[2px] active:shadow-none ${
            pressed ? "translate-y-[2px] shadow-none" : ""
          }`}
          style={{ transform: pressed ? "translateY(2px)" : undefined }}
        >
          {ctaLabel} <span aria-hidden="true">→</span>
        </button>
        <p className="mt-2 font-body text-xs text-paper/70">
          Klik untuk memilih slot. Petualanganmu dimulai di Greenhaven Village.
        </p>
      </div>
    </section>
  );
}
