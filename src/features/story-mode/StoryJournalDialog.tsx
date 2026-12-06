import { STORY_CHARACTERS } from "@/data/story-mode/characterDefinitions";
import { STORY_COLLECTIBLES, STORY_COLLECTIBLE_CATEGORY_LABEL } from "@/data/story-mode/collectibleDefinitions";
import { STORY_QUESTS, STORY_QUEST_TYPE_LABEL } from "@/data/story-mode/questDefinitions";
import { getCurrentObjective } from "@/engine/story-mode/questEngine";
import { useGameStore } from "@/stores/gameStore";

interface StoryJournalDialogProps {
  open: boolean;
  onClose: () => void;
}

/** Story Mode journal: quests, collectibles, learned characters, and discoveries. */
export function StoryJournalDialog({ open, onClose }: StoryJournalDialogProps) {
  const storyMode = useGameStore((state) => state.storyMode);
  if (!open) return null;

  const visibleQuests = STORY_QUESTS.filter((quest) => {
    const progress = storyMode.questProgress[quest.id];
    return progress?.status === "active" || progress?.status === "completed" || progress?.status === "available";
  });
  const collected = new Set(storyMode.collectedItemIds);

  return (
    <div className="absolute inset-0 z-40 flex items-end bg-ink/55 p-3 sm:items-center sm:justify-center sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Jurnal Story Mode"
        className="max-h-[88dvh] w-full max-w-3xl overflow-y-auto rounded-card border border-border bg-paper p-6 shadow-card"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-display text-2xl font-bold text-ink">Jurnal Petualangan</p>
            <p className="mt-1 font-body text-sm text-muted">Misi, koleksi, dan orang yang kamu temui di Verdantia.</p>
          </div>
          <button type="button" onClick={onClose} className="min-h-11 min-w-11 rounded-full border border-border px-3 font-body text-sm font-bold text-ink" aria-label="Tutup jurnal">
            Tutup
          </button>
        </div>

        <h2 className="mt-6 font-display text-lg font-bold text-ink">Misi</h2>
        {visibleQuests.length === 0 ? (
          <p className="mt-2 font-body text-sm text-muted">Belum ada misi aktif. Bicara dengan penduduk desa untuk memulai.</p>
        ) : (
          <div className="mt-3 grid gap-2">
            {visibleQuests.map((quest) => {
              const progress = storyMode.questProgress[quest.id];
              const objective = getCurrentObjective(quest, progress);
              return (
                <article key={quest.id} className="rounded-panel border border-border bg-cream p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-ink">{quest.title}</h3>
                    <span className={`rounded-full px-2.5 py-1 font-body text-xs font-bold ${progress?.status === "completed" ? "bg-leaf text-white" : "bg-paper text-muted"}`}>
                      {STORY_QUEST_TYPE_LABEL[quest.type]} · {progress?.status === "completed" ? "Selesai" : progress?.status === "available" ? "Tersedia" : "Aktif"}
                    </span>
                  </div>
                  <p className="mt-2 font-body text-sm leading-relaxed text-muted">{quest.description}</p>
                  {objective ? (
                    <p className="mt-2 font-body text-sm font-bold text-leaf">{objective.description} ({objective.current}/{objective.required})</p>
                  ) : progress?.status === "completed" ? (
                    <p className="mt-2 font-body text-sm font-bold text-leaf">Semua tujuan tercapai.</p>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}

        <h2 className="mt-7 font-display text-lg font-bold text-ink">Koleksi ({collected.size}/{STORY_COLLECTIBLES.length})</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {STORY_COLLECTIBLES.map((item) => {
            const owned = collected.has(item.id);
            return (
              <article key={item.id} className={`rounded-panel border p-4 ${owned ? "border-leaf/40 bg-leaf-soft" : "border-border bg-cream opacity-60"}`}>
                <p className="font-body text-xs font-bold uppercase tracking-wide text-muted">{STORY_COLLECTIBLE_CATEGORY_LABEL[item.category]}</p>
                <h3 className="mt-1 font-display font-bold text-ink">{owned ? item.name : "Belum ditemukan"}</h3>
                <p className="mt-1 font-body text-sm leading-relaxed text-muted">{owned ? item.journalEntry ?? item.description : item.description}</p>
              </article>
            );
          })}
        </div>

        <h2 className="mt-7 font-display text-lg font-bold text-ink">Orang yang Ditemui</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {STORY_CHARACTERS.filter((c) => c.id !== "player").map((character) => (
            <article key={character.id} className="rounded-panel border border-border bg-cream p-4">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ backgroundColor: character.accent }} />
                <h3 className="font-display font-bold text-ink">{character.name}</h3>
              </div>
              <p className="mt-1 font-body text-xs font-bold uppercase tracking-wide text-muted">{character.role}</p>
              <p className="mt-2 font-body text-sm leading-relaxed text-muted">{character.biography}</p>
            </article>
          ))}
        </div>

        <h2 className="mt-7 font-display text-lg font-bold text-ink">Lokasi Ditemukan ({storyMode.discoveredLocationIds.length})</h2>
        {storyMode.discoveredLocationIds.length === 0 ? (
          <p className="mt-2 font-body text-sm text-muted">Jelajahi Verdantia untuk menemukan tempat-tempat baru.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {storyMode.discoveredLocationIds.map((id) => (
              <li key={id} className="rounded-full bg-water-soft px-3 py-1.5 font-body text-sm font-bold text-ink">
                {id.replace(/-/g, " ")}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
