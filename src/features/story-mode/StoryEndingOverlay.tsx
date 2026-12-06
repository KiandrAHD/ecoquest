import { getStoryEnding } from "@/data/story-mode/endingDefinitions";

interface StoryEndingOverlayProps {
  endingId: string;
  onMenu: () => void;
  onNewAdventure: () => void;
}

/** Ending screen shown once Story Mode records its campaign ending. */
export function StoryEndingOverlay({ endingId, onMenu, onNewAdventure }: StoryEndingOverlayProps) {
  const ending = getStoryEnding(endingId);
  if (!ending) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-ink/70 px-4">
      <section aria-label="Akhir cerita" className="w-full max-w-lg rounded-card border border-border bg-paper p-7 text-center shadow-card sm:p-10">
        <p className="font-body text-xs font-extrabold uppercase tracking-[0.18em] text-leaf">Akhir Bab · Verdantia</p>
        <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl" style={{ color: ending.accent }}>
          {ending.title}
        </h2>
        <p className="mx-auto mt-4 max-w-md font-body leading-relaxed text-muted">{ending.summary}</p>
        <div className="mt-8 grid gap-2 sm:grid-cols-2">
          <button type="button" onClick={onMenu} className="min-h-12 rounded-full bg-leaf px-5 py-3 font-body text-sm font-bold text-white">
            Kembali ke Menu
          </button>
          <button type="button" onClick={onNewAdventure} className="min-h-12 rounded-full border border-border px-5 py-3 font-body text-sm font-bold text-ink">
            Petualangan Baru
          </button>
        </div>
      </section>
    </div>
  );
}
