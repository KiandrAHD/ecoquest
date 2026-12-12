import { useMemo, useState } from "react";
import { STORY_COLLECTIBLES, STORY_COLLECTIBLE_CATEGORY_LABEL, getStoryCollectible } from "@/data/story-mode/collectibleDefinitions";
import { STORY_DOCUMENTS, isStoryDocument } from "@/data/story-mode/documentDefinitions";
import { STORY_QUESTS, STORY_QUEST_TYPE_LABEL } from "@/data/story-mode/questDefinitions";
import { getStoryWildlife } from "@/data/story-mode/wildlifeDefinitions";
import { getStoryRegion } from "@/data/story-mode/regionDefinitions";
import { getCurrentObjective } from "@/engine/story-mode/questEngine";
import { useGameStore } from "@/stores/gameStore";

export type StoryBagTab = "inventaris" | "jurnal" | "satwa" | "misi";

const TABS: Array<{ id: StoryBagTab; label: string }> = [
  { id: "inventaris", label: "Inventaris" },
  { id: "jurnal", label: "Jurnal" },
  { id: "satwa", label: "Satwa dan Temuan" },
  { id: "misi", label: "Misi" },
];

interface StoryAdventureBagProps {
  open: boolean;
  initialTab?: StoryBagTab;
  onClose: () => void;
  /** Reopen a saved document in the reader. */
  onOpenDocument: (itemId: string) => void;
}

/**
 * Tas Petualang: the player's single adventure inventory.
 *
 * Reads only authoritative save state (`collectedItemIds`,
 * `discoveredLocationIds`, `questProgress`). It never writes progress, so the
 * bag can never create items or duplicate storage.
 */
export function StoryAdventureBag({ open, initialTab = "inventaris", onClose, onOpenDocument }: StoryAdventureBagProps) {
  const storyMode = useGameStore((state) => state.storyMode);
  const [tab, setTab] = useState<StoryBagTab>(initialTab);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const collected = useMemo(() => new Set(storyMode.collectedItemIds), [storyMode.collectedItemIds]);
  const ownedItems = useMemo(
    () => STORY_COLLECTIBLES.filter((item) => collected.has(item.id)),
    [collected],
  );
  const selectedItem = selectedItemId ? getStoryCollectible(selectedItemId) : undefined;
  const wildlifeFindings = useMemo(
    () =>
      storyMode.discoveredLocationIds
        .filter((id) => id.startsWith("wildlife:"))
        .map((id) => {
          const wildlife = getStoryWildlife(id.slice("wildlife:".length));
          return wildlife ? { id, wildlife } : null;
        })
        .filter((entry): entry is { id: string; wildlife: NonNullable<ReturnType<typeof getStoryWildlife>> } => entry !== null),
    [storyMode.discoveredLocationIds],
  );
  const otherFindings = useMemo(
    () => storyMode.discoveredLocationIds.filter((id) => !id.startsWith("wildlife:")),
    [storyMode.discoveredLocationIds],
  );
  const activeQuests = useMemo(
    () => STORY_QUESTS.filter((quest) => storyMode.questProgress[quest.id]?.status === "active"),
    [storyMode.questProgress],
  );

  if (!open) return null;

  return (
    <div className="absolute inset-0 z-40 flex items-end bg-ink/55 p-3 sm:items-center sm:justify-center sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Tas Petualang"
        className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-card border border-border bg-paper shadow-card"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <p className="font-display text-2xl font-bold text-ink">Tas Petualang</p>
            <p className="mt-1 font-body text-sm text-muted">Barang temuan, catatan, satwa, dan misi perjalananmu di Verdantia.</p>
          </div>
          <button type="button" onClick={onClose} className="min-h-11 min-w-11 rounded-full border border-border px-3 font-body text-sm font-bold text-ink" aria-label="Tutup tas">
            Tutup
          </button>
        </div>

        <div role="tablist" aria-label="Bagian tas" className="flex gap-1 overflow-x-auto border-b border-border px-3 py-2 sm:px-5">
          {TABS.map((entry) => {
            const active = tab === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                id={`bag-tab-${entry.id}`}
                aria-selected={active}
                aria-controls={`bag-panel-${entry.id}`}
                onClick={() => setTab(entry.id)}
                className={`min-h-10 shrink-0 rounded-full px-3 py-1.5 font-body text-sm font-bold ${active ? "bg-leaf text-white" : "text-muted hover:bg-cream"}`}
              >
                {entry.label}
              </button>
            );
          })}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {tab === "inventaris" ? (
            <div role="tabpanel" id="bag-panel-inventaris" aria-labelledby="bag-tab-inventaris" className="grid gap-4 sm:grid-cols-[1fr_1.2fr]">
              <div>
                {ownedItems.length === 0 ? (
                  <p className="font-body text-sm text-muted">Tas masih kosong. Cari barang berkilau atau dokumen di sepanjang jalan.</p>
                ) : (
                  <ul className="grid gap-2">
                    {ownedItems.map((item) => {
                      const active = selectedItemId === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedItemId(item.id)}
                            aria-pressed={active}
                            className={`w-full rounded-panel border p-3 text-left ${active ? "border-leaf bg-leaf-soft" : "border-border bg-cream"}`}
                          >
                            <p className="font-body text-[11px] font-bold uppercase tracking-wide text-muted">{STORY_COLLECTIBLE_CATEGORY_LABEL[item.category]}</p>
                            <p className="mt-0.5 font-display font-bold text-ink">{item.name}</p>
                            <p className="mt-0.5 font-body text-xs text-muted">{getStoryRegion(item.regionId)?.name ?? item.regionId}</p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              <div className="rounded-panel border border-border bg-cream p-4">
                {selectedItem ? (
                  <>
                    <p className="font-body text-xs font-bold uppercase tracking-wide text-muted">{STORY_COLLECTIBLE_CATEGORY_LABEL[selectedItem.category]}</p>
                    <h2 className="mt-1 font-display text-xl font-bold text-ink">{selectedItem.name}</h2>
                    <p className="mt-1 font-body text-xs font-bold text-leaf">{getStoryRegion(selectedItem.regionId)?.name ?? selectedItem.regionId}</p>
                    <p className="mt-3 font-body text-sm leading-relaxed text-ink">{selectedItem.description}</p>
                    {selectedItem.journalEntry ? (
                      <p className="mt-3 border-t border-border pt-3 font-body text-sm leading-relaxed text-muted">{selectedItem.journalEntry}</p>
                    ) : null}
                    {isStoryDocument(selectedItem.id) ? (
                      <button
                        type="button"
                        onClick={() => onOpenDocument(selectedItem.id)}
                        className="mt-4 min-h-11 rounded-full bg-leaf px-4 py-2 font-body text-sm font-bold text-white"
                      >
                        Baca dokumen
                      </button>
                    ) : null}
                  </>
                ) : (
                  <p className="font-body text-sm text-muted">Pilih barang untuk melihat catatan detailnya.</p>
                )}
              </div>
            </div>
          ) : null}

          {tab === "jurnal" ? (
            <div role="tabpanel" id="bag-panel-jurnal" aria-labelledby="bag-tab-jurnal" className="grid gap-2 sm:grid-cols-2">
              {STORY_DOCUMENTS.map((document) => {
                const saved = collected.has(document.itemId);
                const collectible = getStoryCollectible(document.itemId);
                return (
                  <article key={document.itemId} className={`rounded-panel border p-4 ${saved ? "border-leaf/40 bg-leaf-soft" : "border-border bg-cream"}`}>
                    <p className="font-body text-[11px] font-bold uppercase tracking-wide text-muted">{saved ? "Tersimpan" : "Belum ditemukan"}</p>
                    <h2 className="mt-1 font-display font-bold text-ink">{saved || !collectible ? document.title : "Dokumen terkunci"}</h2>
                    <p className="mt-1 font-body text-xs text-muted">{saved ? document.dateLabel : "Temukan dokumen ini di dunia untuk membukanya."}</p>
                    {saved ? (
                      <button
                        type="button"
                        onClick={() => onOpenDocument(document.itemId)}
                        className="mt-3 min-h-10 rounded-full border border-border px-3 py-1.5 font-body text-sm font-bold text-ink"
                      >
                        Buka lagi
                      </button>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : null}

          {tab === "satwa" ? (
            <div role="tabpanel" id="bag-panel-satwa" aria-labelledby="bag-tab-satwa">
              <h2 className="font-display text-lg font-bold text-ink">Satwa Diamati ({wildlifeFindings.length})</h2>
              {wildlifeFindings.length === 0 ? (
                <p className="mt-2 font-body text-sm text-muted">Belum ada satwa yang diamati. Dekati hewan di tiap kawasan lalu tekan E.</p>
              ) : (
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {wildlifeFindings.map(({ id, wildlife }) => (
                    <li key={id} className="rounded-panel border border-leaf/40 bg-leaf-soft p-4">
                      <h3 className="font-display font-bold text-ink">{wildlife.species}</h3>
                      <p className="mt-1 font-body text-xs font-bold uppercase tracking-wide text-muted">{getStoryRegion(wildlife.regionId)?.name ?? wildlife.regionId}</p>
                      <p className="mt-2 font-body text-sm leading-relaxed text-muted">{wildlife.observation}</p>
                    </li>
                  ))}
                </ul>
              )}

              <h2 className="mt-6 font-display text-lg font-bold text-ink">Temuan Tempat ({otherFindings.length})</h2>
              {otherFindings.length === 0 ? (
                <p className="mt-2 font-body text-sm text-muted">Jelajahi Verdantia untuk menemukan tempat-tempat baru.</p>
              ) : (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {otherFindings.map((id) => (
                    <li key={id} className="rounded-full bg-water-soft px-3 py-1.5 font-body text-sm font-bold text-ink">
                      {id.replace(/-/g, " ")}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {tab === "misi" ? (
            <div role="tabpanel" id="bag-panel-misi" aria-labelledby="bag-tab-misi">
              <h2 className="font-display text-lg font-bold text-ink">Misi Aktif ({activeQuests.length})</h2>
              {activeQuests.length === 0 ? (
                <p className="mt-2 font-body text-sm text-muted">Belum ada misi aktif. Bicara dengan penduduk desa untuk memulai.</p>
              ) : (
                <div className="mt-3 grid gap-2">
                  {activeQuests.map((quest) => {
                    const progress = storyMode.questProgress[quest.id];
                    const objective = getCurrentObjective(quest, progress);
                    return (
                      <article key={quest.id} className="rounded-panel border border-border bg-cream p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display font-bold text-ink">{quest.title}</h3>
                          <span className="rounded-full bg-paper px-2.5 py-1 font-body text-xs font-bold text-muted">{STORY_QUEST_TYPE_LABEL[quest.type]}</span>
                        </div>
                        <p className="mt-2 font-body text-sm leading-relaxed text-muted">{quest.description}</p>
                        {objective ? (
                          <p className="mt-2 font-body text-sm font-bold text-leaf">{objective.description} ({objective.current}/{objective.required})</p>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}

              <h2 className="mt-6 font-display text-lg font-bold text-ink">Riwayat Misi Selesai</h2>
              <ul className="mt-2 grid gap-1">
                {STORY_QUESTS.filter((quest) => storyMode.questProgress[quest.id]?.status === "completed").map((quest) => (
                  <li key={quest.id} className="rounded-panel border border-border bg-paper px-3 py-2 font-body text-sm text-muted">
                    {quest.title}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
