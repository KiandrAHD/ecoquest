interface EcoMascotProps {
  size?: number;
  mood?: "idle" | "hint" | "talk";
  className?: string;
}

/**
 * ECO — the leaf-robot companion.
 *
 * Artwork source of truth is the official product asset
 * (`public/assets/branding/eco-mascot.png`, copied from the read-only product
 * documentation). This component only frames/crops it; it does not redraw a
 * different character. Moods are expressed with subtle motion and a caption
 * for assistive technology.
 */
export function EcoMascot({ size = 72, mood = "idle", className = "" }: EcoMascotProps) {
  const label =
    mood === "idle" ? "Maskot ECO, ekspresi ramah" : mood === "hint" ? "Maskot ECO memberi petunjuk" : "Maskot ECO sedang berbicara";
  const motion = mood === "hint" ? "anim-bob" : mood === "talk" ? "" : "anim-bob";

  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-block ${motion} ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src="/assets/branding/eco-mascot.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="h-full w-full object-contain drop-shadow-[0_10px_10px_rgba(22,74,50,.18)]"
      />
    </span>
  );
}
