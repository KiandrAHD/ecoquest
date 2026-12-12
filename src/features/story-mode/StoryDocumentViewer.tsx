import { getStoryCollectible, STORY_COLLECTIBLE_CATEGORY_LABEL } from "@/data/story-mode/collectibleDefinitions";
import { getStoryDocument } from "@/data/story-mode/documentDefinitions";

interface StoryDocumentViewerProps {
  itemId: string | null;
  onSave: (itemId: string) => void;
  onClose: () => void;
  /** Saved to the bag already: show a read-only reader, not a save action. */
  alreadySaved?: boolean;
}

/** Read-first document viewer. Saving stays an explicit player action. */
export function StoryDocumentViewer({ itemId, onSave, onClose, alreadySaved = false }: StoryDocumentViewerProps) {
  if (!itemId) return null;
  const document = getStoryDocument(itemId);
  const collectible = getStoryCollectible(itemId);
  if (!document || !collectible) return null;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/70 p-4" role="dialog" aria-modal="true" aria-labelledby="story-document-title">
      <article className="max-h-full w-full max-w-xl overflow-y-auto rounded-card border-4 border-wood-dark bg-[#f8edcf] p-5 shadow-card sm:p-7">
        <div className="flex items-start justify-between gap-3 border-b border-wood/30 pb-3">
          <div>
            <p className="font-body text-xs font-bold uppercase tracking-wide text-muted">{STORY_COLLECTIBLE_CATEGORY_LABEL[collectible.category]}</p>
            <h2 id="story-document-title" className="font-display text-2xl font-bold text-ink">{document.title}</h2>
            <p className="mt-1 font-body text-xs text-muted">{document.dateLabel}</p>
          </div>
          <button type="button" onClick={onClose} className="min-h-11 rounded-full border border-border px-3 font-body text-sm font-bold text-ink" aria-label="Tutup dokumen">
            Tutup
          </button>
        </div>
        <p className="mt-4 rounded border border-wood/25 bg-paper/60 p-3 font-body text-sm italic text-muted">{document.context}</p>
        <div className="mt-5 space-y-4 font-body leading-7 text-ink">
          {document.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-wood/30 pt-4">
          <button type="button" onClick={onClose} className="min-h-11 rounded-full border border-border px-4 font-body text-sm font-bold text-ink">Tutup</button>
          {alreadySaved ? (
            <span className="self-center font-body text-xs font-bold text-leaf">Tersimpan di Tas Petualang</span>
          ) : (
            <button type="button" onClick={() => onSave(itemId)} className="min-h-11 rounded-full bg-leaf px-4 font-body text-sm font-bold text-white">Simpan ke Jurnal</button>
          )}
        </div>
      </article>
    </div>
  );
}
