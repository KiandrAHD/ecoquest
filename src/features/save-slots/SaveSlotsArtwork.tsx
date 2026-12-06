/**
 * Coherent game-style visuals for the Save Slot Selection screen.
 * Self-contained SVG scene used by SaveSlotsScreen (no external assets).
 * ponytail: SVG illustration is a documented placeholder until final
 * commissioned art is approved; replace src only, keep the component API.
 */

interface SaveSlotsArtworkProps {
  variant: "mission" | "story" | "empty" | "mismatch";
  className?: string;
}

/** Illustrated artwork panel for slot cards and the selector header. */
export function SaveSlotsArtwork({ variant, className = "" }: SaveSlotsArtworkProps) {
  if (variant === "story") {
    return (
      <svg
        viewBox="0 0 420 190"
        role="img"
        aria-hidden="true"
        className={className}
        preserveAspectRatio="xMidYMid slice"
      >
        <title>Pratinjau Greenhaven Village</title>
        <defs>
          <linearGradient id="story-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cfe9c9" />
            <stop offset="55%" stopColor="#a8d77d" />
            <stop offset="100%" stopColor="#4f9655" />
          </linearGradient>
          <linearGradient id="story-water" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#3c9ec1" />
            <stop offset="100%" stopColor="#74d2dd" />
          </linearGradient>
        </defs>
        <rect width="420" height="190" fill="url(#story-sky)" />
        <circle cx="344" cy="38" r="22" fill="#e5bc50" />
        <circle cx="344" cy="38" r="34" fill="#e5bc50" opacity="0.25" />
        <path d="M0 118 Q105 88 210 112 T420 104 V190 H0 Z" fill="#4f9655" />
        <path d="M0 132 Q120 108 220 124 T420 118 V190 H0 Z" fill="#3f7a52" />
        <path d="M0 160 C120 146 300 170 420 152 V190 H0 Z" fill="url(#story-water)" opacity="0.9" />
        <path d="M120 190 C150 150 190 138 230 146 L210 190 Z" fill="#e6d9b0" opacity="0.85" />
        <path d="M185 118 L235 118 L228 140 L192 140 Z" fill="#8a6a4a" />
        <path d="M180 118 L210 96 L240 118 Z" fill="#7a3f2a" />
        <rect x="202" y="128" width="16" height="20" rx="3" fill="#5a4634" />
        <g>
          <rect x="72" y="112" width="10" height="34" rx="3" fill="#6b4a2f" />
          <circle cx="77" cy="100" r="26" fill="#3f7a52" />
          <circle cx="60" cy="112" r="18" fill="#4d8b53" />
          <circle cx="96" cy="110" r="18" fill="#2f6b36" />
        </g>
        <g>
          <rect x="312" y="108" width="9" height="30" rx="3" fill="#6b4a2f" />
          <circle cx="316" cy="98" r="22" fill="#4d8b53" />
          <circle cx="302" cy="108" r="15" fill="#3f7a52" />
        </g>
        <g>
          <circle cx="210" cy="128" r="10" fill="#f0bb8d" />
          <path d="M196 136 Q210 130 224 136 L226 158 L194 158 Z" fill="#3f7a52" />
          <circle cx="210" cy="162" r="4" fill="#253f31" />
        </g>
      </svg>
    );
  }

  if (variant === "mismatch") {
    return (
      <svg viewBox="0 0 420 190" role="img" aria-hidden="true" className={className} preserveAspectRatio="xMidYMid slice">
        <title>Mode tidak cocok</title>
        <rect width="420" height="190" fill="#efe7d3" />
        <circle cx="210" cy="86" r="34" fill="#e5bc50" opacity="0.5" />
        <g stroke="#9a7a3a" strokeWidth="6" strokeLinecap="round">
          <path d="M188 62 L232 110" />
          <path d="M232 62 L188 110" />
        </g>
        <rect x="120" y="128" width="180" height="10" rx="5" fill="#c9b48a" opacity="0.7" />
      </svg>
    );
  }

  if (variant === "empty") {
    return (
      <svg viewBox="0 0 420 190" role="img" aria-hidden="true" className={className} preserveAspectRatio="xMidYMid slice">
        <title>Slot kosong</title>
        <rect width="420" height="190" fill="#f4f7ec" />
        <g opacity="0.85">
          <circle cx="210" cy="80" r="26" fill="none" stroke="#b7c8a3" strokeWidth="3" strokeDasharray="8 6" />
          <path d="M210 66 V94 M196 80 H224" stroke="#b7c8a3" strokeWidth="4" strokeLinecap="round" />
        </g>
        <rect x="150" y="124" width="120" height="8" rx="4" fill="#d8e4c8" />
      </svg>
    );
  }

  // mission variant
  return (
    <svg viewBox="0 0 420 190" role="img" aria-hidden="true" className={className} preserveAspectRatio="xMidYMid slice">
      <title>Pratinjau Nusantara Valley</title>
      <defs>
        <linearGradient id="mission-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#87cdeb" />
          <stop offset="100%" stopColor="#dff5f4" />
        </linearGradient>
      </defs>
      <rect width="420" height="190" fill="url(#mission-sky)" />
      <circle cx="56" cy="36" r="16" fill="#e5bc50" />
      <path d="M0 128 Q110 102 210 120 T420 112 V190 H0 Z" fill="#78b866" />
      <path d="M0 146 Q130 124 240 136 T420 130 V190 H0 Z" fill="#4f9655" />
      <path d="M150 190 C180 140 210 122 250 128 L230 190 Z" fill="#f4dfad" />
      <g>
        <rect x="86" y="104" width="10" height="30" rx="3" fill="#6b4a2f" />
        <circle cx="91" cy="94" r="22" fill="#3f7a52" />
        <circle cx="74" cy="104" r="15" fill="#4d8b53" />
      </g>
      <g>
        <rect x="310" y="100" width="44" height="30" rx="4" fill="#f7f3df" stroke="#c9b48a" strokeWidth="2" />
        <path d="M304 102 L332 82 L360 102 Z" fill="#c96555" />
        <rect x="326" y="112" width="12" height="18" rx="3" fill="#246747" />
      </g>
      <path d="M20 170 C120 150 300 178 400 158" fill="none" stroke="#3eafd0" strokeWidth="8" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}
