interface EcoMascotProps {
  size?: number;
  mood?: "idle" | "hint" | "talk";
  className?: string;
}

/**
 * ECO — the leaf-robot companion. Placeholder vector art; final artwork will be
 * produced later and referenced by asset path instead of inline SVG.
 */
export function EcoMascot({ size = 72, mood = "idle", className = "" }: EcoMascotProps) {
  const eyeR = mood === "talk" ? 4.2 : 3.4;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Maskot ECO, ekspresi ${mood === "idle" ? "netral" : mood === "hint" ? "memberi petunjuk" : "berbicara"}`}
      className={className}
    >
      {/* leaf on head */}
      <path d="M50 14c-10 2-15 9-15 17 0 4 2 7 5 8 6-9 12-13 22-15-4 12-11 17-22 19 3 3 8 4 12 2 7-3 11-12 11-21 0-4-1-7-3-10z" fill="#4d8b53" />
      <rect x="44" y="26" width="4" height="8" rx="2" fill="#164a32" />
      {/* head */}
      <circle cx="50" cy="52" r="26" fill="#4d8b53" />
      {/* visor */}
      <ellipse cx="50" cy="54" rx="19" ry="15" fill="#1d2f26" />
      {/* eyes */}
      <circle cx="43" cy="52" r={eyeR} fill="#e7f1df" />
      <circle cx="57" cy="52" r={eyeR} fill="#e7f1df" />
      {/* smile */}
      <path d="M44 60c2 3 10 3 12 0" stroke="#e7f1df" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {/* body */}
      <rect x="36" y="76" width="28" height="18" rx="8" fill="#246747" />
      <rect x="43" y="82" width="6" height="6" rx="2" fill="#e5bc50" />
      <rect x="51" y="82" width="6" height="6" rx="2" fill="#079ac4" />
    </svg>
  );
}
