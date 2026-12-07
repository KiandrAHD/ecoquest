/**
 * Original SVG mode illustrations for the Main Menu cards.
 *
 * Both scenes share one horizon/eye-level and palette family so the two cards
 * read as a coherent set, while each communicates its mode:
 *   - Campaign: an environmental-simulation valley (river, solar, recycling).
 *   - Story: an exploration adventure (woods, bridge, lone traveller).
 * `ponytail:` these are documented development placeholders — swap the SVG
 * bodies under the same component names when commissioned art arrives.
 */

export function CampaignIllustration() {
  return (
    <svg
      viewBox="0 0 520 320"
      aria-hidden="true"
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="campaign-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe6f2" />
          <stop offset="1" stopColor="#eaf7dc" />
        </linearGradient>
      </defs>
      <rect width="520" height="320" fill="url(#campaign-sky)" />
      <circle cx="430" cy="60" r="30" fill="#ffe9a8" opacity="0.9" />
      <circle cx="430" cy="60" r="46" fill="#fff0bf" opacity="0.35" />

      {/* Distant hills */}
      <path d="M0 150 Q90 100 190 138 T420 128 Q470 122 520 144 V320 H0 Z" fill="#9fd58f" opacity="0.75" />
      <path d="M0 176 Q140 132 300 168 T520 156 V320 H0 Z" fill="#7ec06f" />

      {/* River */}
      <path d="M0 236 C120 214 250 262 400 236 T520 250 V320 H0 Z" fill="#5fb0d6" opacity="0.9" />
      <path d="M0 250 C140 230 260 274 410 250 T520 262 V320 H0 Z" fill="#4f9fc9" opacity="0.8" />

      {/* Fields */}
      <g opacity="0.9">
        <rect x="300" y="196" width="150" height="10" rx="4" fill="#e6d9b0" />
        <rect x="308" y="210" width="150" height="10" rx="4" fill="#d8c89a" />
        <rect x="316" y="224" width="150" height="10" rx="4" fill="#c9b884" />
      </g>

      {/* Solar array on the ridge */}
      <g transform="translate(352,150)">
        <rect x="0" y="26" width="10" height="34" rx="3" fill="#5a4634" />
        <rect x="44" y="26" width="10" height="34" rx="3" fill="#5a4634" />
        <g transform="skewX(-10)">
          <rect x="2" y="4" width="56" height="30" rx="3" fill="#2a6ea8" />
          <rect x="6" y="8" width="20" height="10" fill="#9fd0ef" opacity="0.7" />
          <rect x="30" y="8" width="20" height="10" fill="#9fd0ef" opacity="0.5" />
          <rect x="6" y="20" width="20" height="9" fill="#9fd0ef" opacity="0.4" />
          <rect x="30" y="20" width="20" height="9" fill="#9fd0ef" opacity="0.6" />
        </g>
      </g>

      {/* Village buildings */}
      <g>
        <rect x="70" y="168" width="64" height="52" rx="4" fill="#f2e2c4" />
        <path d="M62 170 L102 138 L142 170 Z" fill="#b5543f" />
        <rect x="88" y="188" width="12" height="16" fill="#ffe9a8" />
        <rect x="112" y="188" width="12" height="16" fill="#ffe9a8" />

        <rect x="152" y="182" width="52" height="40" rx="4" fill="#e8d3b0" />
        <path d="M146 184 L178 158 L210 184 Z" fill="#8f4a3a" />
        <rect x="170" y="198" width="12" height="14" fill="#ffe9a8" />
      </g>

      {/* Recycle station */}
      <g transform="translate(220,206)">
        <rect x="0" y="0" width="58" height="34" rx="5" fill="#3f7a52" />
        <rect x="4" y="4" width="50" height="26" rx="4" fill="#eaf7dc" />
        <path d="M18 12 l6 10 h-4 l3 6 h-10 l3 -6 h-4 z" fill="#2f6b36" />
        <path d="M38 12 l6 10 h-4 l3 6 h-10 l3 -6 h-4 z" fill="#2f6b36" opacity="0.7" />
      </g>

      {/* Trees */}
      <g>
        <rect x="20" y="176" width="8" height="30" rx="3" fill="#5a4634" />
        <circle cx="24" cy="168" r="22" fill="#4d8b53" />
        <circle cx="24" cy="164" r="16" fill="#6faa63" />
        <rect x="470" y="180" width="8" height="30" rx="3" fill="#5a4634" />
        <circle cx="474" cy="172" r="22" fill="#4d8b53" />
        <circle cx="474" cy="168" r="16" fill="#6faa63" />
      </g>
    </svg>
  );
}

export function StoryIllustration() {
  return (
    <svg
      viewBox="0 0 520 320"
      aria-hidden="true"
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="story-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfe6c4" />
          <stop offset="1" stopColor="#eef7e2" />
        </linearGradient>
      </defs>
      <rect width="520" height="320" fill="url(#story-sky)" />
      <circle cx="96" cy="64" r="26" fill="#fff2c4" opacity="0.85" />

      {/* Layered forest ridge */}
      <path d="M0 138 Q70 96 150 128 T320 116 Q400 96 520 132 V320 H0 Z" fill="#8fc27e" opacity="0.7" />
      <path d="M0 168 Q120 128 260 158 T520 150 V320 H0 Z" fill="#6aac5f" />

      {/* River through the woods */}
      <path d="M0 232 C140 210 260 268 420 236 T520 252 V320 H0 Z" fill="#5fb0d6" opacity="0.92" />
      <path d="M0 248 C150 228 270 280 430 250 T520 262 V320 H0 Z" fill="#4f9fc9" opacity="0.8" />
      {/* Bridge across the river */}
      <g>
        <rect x="196" y="238" width="120" height="14" rx="4" fill="#9a6a3a" />
        <rect x="196" y="224" width="120" height="6" rx="3" fill="#7a4f2a" />
        <rect x="200" y="224" width="6" height="30" rx="2" fill="#7a4f2a" />
        <rect x="306" y="224" width="6" height="30" rx="2" fill="#7a4f2a" />
      </g>

      {/* Big foreground trees with layered canopies */}
      <g>
        <rect x="44" y="150" width="14" height="70" rx="5" fill="#5a4634" />
        <circle cx="51" cy="140" r="42" fill="#2f6b36" />
        <circle cx="38" cy="150" r="28" fill="#4d8b53" />
        <circle cx="66" cy="146" r="26" fill="#6faa63" />
        <circle cx="51" cy="126" r="24" fill="#7cbf6c" />

        <rect x="430" y="160" width="12" height="60" rx="5" fill="#5a4634" />
        <circle cx="436" cy="150" r="36" fill="#2f6b36" />
        <circle cx="424" cy="158" r="24" fill="#4d8b53" />
        <circle cx="450" cy="154" r="22" fill="#6faa63" />
      </g>

      {/* Traveller on the far bank */}
      <g transform="translate(300,196)">
        <ellipse cx="8" cy="40" rx="12" ry="4" fill="#14301f" opacity="0.3" />
        <rect x="3" y="10" width="12" height="26" rx="4" fill="#e0a33e" />
        <circle cx="9" cy="6" r="8" fill="#f0c39a" />
        <path d="M1 4 a8 8 0 0 1 16 0 z" fill="#3d2b1f" />
      </g>

      {/* Path ahead */}
      <path d="M320 236 Q380 210 470 196 L520 200 V320 H320 Z" fill="#e6d9b0" opacity="0.7" />
    </svg>
  );
}
