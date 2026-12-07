import { useState } from "react";
import { useAppStore } from "@/stores/appStore";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SaveSlotsArtwork } from "@/features/save-slots/SaveSlotsArtwork";
import { listSlots, startNewGameInSlot, continueSlot, deleteSlotById, formatLastPlayed, formatPlaytime, slotCompletionPercent, slotEpisodeLabel, slotIsOccupied, slotHasProgress, slotIsCompleted, type SaveSlot, type SaveSlotId, type SaveSlotMode } from "@/features/save-slots/saveSlotActions";

const COPY: Record<SaveSlotMode, { label: string; heading: string; description: string; empty: string }> = {
  mission: { label: "EcoQuest Campaign", heading: "Pilih Slot Simpanan", description: "Pilih slot untuk melanjutkan kampanye Nusantara Valley.", empty: "Slot ini kosong. Simpan progres kampanye di sini." },
  story: { label: "Story Mode", heading: "Pilih Slot Petualangan", description: "Pilih slot untuk melanjutkan perjalananmu di Verdantia.", empty: "Slot ini kosong. Simpan petualanganmu di sini." },
};

function SlotCard({ slot, mode, onStart, onContinue, onRequestDelete }: { slot: SaveSlot; mode: SaveSlotMode; onStart: (s: SaveSlot) => void; onContinue: (s: SaveSlot) => void; onRequestDelete: (s: SaveSlot) => void }) {
  const occupied = slotIsOccupied(slot); const completion = slotCompletionPercent(slot, mode); const number = slot.id.replace("slot-", "");
  return (
    <article className="flex flex-col overflow-hidden rounded-card border border-border bg-paper shadow-card" aria-labelledby={`slot-title-${slot.id}`}>
      <div className="relative">
        <SaveSlotsArtwork variant={occupied ? mode : "empty"} className="h-36 w-full sm:h-40" />
        <span className="absolute left-3 top-3 rounded-full bg-forest px-2.5 py-1 font-body text-xs font-extrabold uppercase tracking-wide text-paper shadow-sm">{COPY[mode].label}</span>
        {occupied && slotIsCompleted(slot, mode) ? <span className="absolute right-3 top-3 rounded-full bg-yellow px-2.5 py-1 font-body text-xs font-extrabold uppercase tracking-wide text-ink shadow-sm">Selesai</span> : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-body text-xs font-extrabold uppercase tracking-[0.16em] text-leaf">Slot {number}</p>
        <h2 id={`slot-title-${slot.id}`} className="mt-1 font-display text-xl font-bold text-ink">{occupied ? slot.name || `Slot ${number}` : "Slot kosong"}</h2>
        {occupied ? (
          <>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 font-body text-sm">
              <div><dt className="text-xs font-bold uppercase tracking-wide text-muted">{mode === "story" ? "Kawasan" : "Progres"}</dt><dd className="font-bold text-ink">{slotEpisodeLabel(slot, mode)}</dd></div>
              <div><dt className="text-xs font-bold uppercase tracking-wide text-muted">Terakhir dimainkan</dt><dd className="font-bold text-ink">{formatLastPlayed(slot.lastPlayedAt)}</dd></div>
              <div><dt className="text-xs font-bold uppercase tracking-wide text-muted">Durasi</dt><dd className="font-bold text-ink">{formatPlaytime(slot.playtimeMs)}</dd></div>
              <div><dt className="text-xs font-bold uppercase tracking-wide text-muted">Progress</dt><dd className="font-bold text-ink">{completion}%</dd></div>
            </dl>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-mint" role="progressbar" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100} aria-label={`Progress ${completion}%`}><div className="h-full rounded-full bg-leaf" style={{ width: `${completion}%` }} /></div>
            <div className="mt-5 grid gap-2">
              <button type="button" onClick={() => onContinue(slot)} className="min-h-12 rounded-control bg-forest px-5 py-3 font-body font-bold text-paper shadow-[0_3px_0_0_var(--color-forest-dark)]">{slotHasProgress(slot, mode) ? "Lanjutkan" : "Mulai"}</button>
              <button type="button" onClick={() => onRequestDelete(slot)} aria-label={`Hapus slot ${number}`} className="min-h-11 rounded-control border border-border bg-paper px-5 py-2.5 font-body font-bold text-ink">Hapus simpanan…</button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-3 font-body text-sm leading-relaxed text-muted">{COPY[mode].empty}</p>
            <div className="mt-5"><button type="button" onClick={() => onStart(slot)} className="min-h-12 w-full rounded-control bg-forest px-5 py-3 font-body font-bold text-paper shadow-[0_3px_0_0_var(--color-forest-dark)]">Permainan baru di slot ini</button></div>
          </>
        )}
      </div>
    </article>
  );
}

/** Mode-specific save selection. The mode is fixed by the route, so the list never mixes modes. */
export function SaveSlotsScreen({ mode }: { mode: SaveSlotMode }) {
  const navigate = useAppStore((state) => state.navigate);
  const [slots, setSlots] = useState<SaveSlot[]>(() => listSlots(mode));
  const [pendingStart, setPendingStart] = useState<SaveSlot | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SaveSlot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const copy = COPY[mode];
  const confirmStart = () => { if (!pendingStart) return; const ok = startNewGameInSlot(pendingStart.id as SaveSlotId, mode); setPendingStart(null); if (!ok) setError("Gagal membuat permainan baru. Periksa penyimpanan browser lalu coba lagi."); };
  return (
    <main className="min-h-[calc(100vh-64px)] bg-[linear-gradient(180deg,#e7f1df,#fafbf3)] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <button type="button" onClick={() => navigate("menu")} className="rounded-full border border-border bg-paper px-4 py-2 font-body font-bold text-ink shadow-sm">← Kembali ke Menu</button>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="font-body text-sm font-extrabold uppercase tracking-[0.16em] text-leaf">{copy.label}</p>
            <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">{copy.heading}</h1>
            <p className="mt-2 max-w-2xl font-body leading-relaxed text-muted">{copy.description}</p>
          </div>
          <span className="rounded-full border border-border bg-paper px-3 py-1.5 font-body text-xs font-bold text-muted">3 slot · Tersimpan otomatis di browser ini</span>
        </div>
        {error ? <p role="alert" className="mt-5 rounded-control border border-red-200 bg-red-50 p-4 font-body text-sm font-bold text-red-800">{error}</p> : null}
        <div className="mt-6 rounded-card border border-border bg-paper p-3 shadow-card sm:p-4"><SaveSlotsArtwork variant={mode} className="h-40 w-full rounded-panel sm:h-52" /></div>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {slots.map((slot) => <SlotCard key={slot.id} slot={slot} mode={mode} onStart={(s) => { setError(null); setPendingStart(s); }} onContinue={(s) => { setError(null); if (!continueSlot(s.id, mode)) setError("Gagal memuat simpanan. Coba lagi."); }} onRequestDelete={setPendingDelete} />)}
        </div>
        <p className="mt-6 rounded-card border border-water/20 bg-water-soft p-4 font-body text-sm leading-relaxed text-ink"><strong>Simpanan {copy.label} terpisah.</strong> Menghapus atau memulai slot di sini tidak memengaruhi simpanan mode lain.</p>
      </div>
      <ConfirmDialog open={pendingStart !== null} title="Mulai permainan baru?" body={pendingStart ? `Slot ${pendingStart.id.replace("slot-", "")} akan dibuat untuk ${copy.label}. Slot lain tidak diubah.` : ""} warning="Permainan baru di slot ini akan menggantikan isinya. Mulai?" confirmLabel="Mulai permainan baru" cancelLabel="Batal" onConfirm={confirmStart} onCancel={() => setPendingStart(null)} />
      <ConfirmDialog open={pendingDelete !== null} title="Hapus simpanan ini?" body={pendingDelete ? `Slot ${pendingDelete.id.replace("slot-", "")} (${copy.label}) akan dihapus permanen. Tindakan ini tidak dapat dibatalkan dan tidak memengaruhi mode lain.` : ""} warning="Penghapusan bersifat permanen. Pastikan kamu benar-benar ingin menghapus simpanan ini." confirmLabel="Ya, hapus simpanan" cancelLabel="Batal" tone="danger" onConfirm={() => { if (pendingDelete) deleteSlotById(pendingDelete.id, mode); setPendingDelete(null); setSlots(listSlots(mode)); }} onCancel={() => setPendingDelete(null)} />
    </main>
  );
}
