import { useMemo, useState } from "react";
import { useAppStore } from "@/stores/appStore";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SaveSlotsArtwork } from "@/features/save-slots/SaveSlotsArtwork";
import {
  listSlots,
  startNewGameInSlot,
  continueSlot,
  deleteSlotById,
  formatLastPlayed,
  formatPlaytime,
  slotCompletionPercent,
  slotEpisodeLabel,
  slotIsOccupied,
  slotHasProgress,
  slotIsCompleted,
  type SaveSlot,
  type SaveSlotId,
  type SaveSlotMode,
} from "@/features/save-slots/saveSlotActions";

function modeLabel(mode: SaveSlotMode): string {
  return mode === "story" ? "Story Mode" : "Misi";
}

function modeBadgeClass(mode: SaveSlotMode | null): string {
  if (mode === "story") return "bg-forest text-paper";
  if (mode === "mission") return "bg-water text-white";
  return "bg-paper text-muted border border-border";
}

function SlotCard({
  slot,
  requestedMode,
  onStart,
  onContinue,
  onRequestDelete,
}: {
  slot: SaveSlot;
  requestedMode: SaveSlotMode;
  onStart: (slot: SaveSlot) => void;
  onContinue: (slot: SaveSlot) => void;
  onRequestDelete: (slot: SaveSlot) => void;
}) {
  const occupied = slotIsOccupied(slot);
  const mismatch = occupied && slot.mode !== requestedMode;
  const inProgress = slotHasProgress(slot);
  const completed = slotIsCompleted(slot);
  const completion = slotCompletionPercent(slot);

  const artworkVariant = mismatch ? "mismatch" : occupied ? (slot.mode ?? requestedMode) : requestedMode;
  const displayMode = slot.mode ?? requestedMode;
  const continueLabel = `${inProgress ? "Lanjutkan" : "Mulai"} — ${modeLabel(displayMode)}`;

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-card border bg-paper shadow-card ${
        mismatch ? "border-market/50" : "border-border"
      }`}
      aria-labelledby={`slot-title-${slot.id}`}
    >
      <div className="relative">
        <SaveSlotsArtwork
          variant={artworkVariant}
          className="h-36 w-full sm:h-40"
        />
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 font-body text-xs font-extrabold uppercase tracking-wide shadow-sm ${modeBadgeClass(displayMode)}`}
        >
          {occupied ? modeLabel(displayMode) : `${modeLabel(requestedMode)} · Baru`}
        </span>
        {completed ? (
          <span className="absolute right-3 top-3 rounded-full bg-yellow px-2.5 py-1 font-body text-xs font-extrabold uppercase tracking-wide text-ink shadow-sm">
            Selesai
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="font-body text-xs font-extrabold uppercase tracking-[0.16em] text-leaf">
          Slot {slot.id.replace("slot-", "")}
        </p>
        <h2 id={`slot-title-${slot.id}`} className="mt-1 font-display text-xl font-bold text-ink">
          {occupied ? slot.name || `Slot ${slot.id.replace("slot-", "")}` : "Slot kosong"}
        </h2>

        {occupied ? (
          <>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 font-body text-sm">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-muted">Perjalanan</dt>
                <dd className="font-bold text-ink">{slotEpisodeLabel(slot)}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-muted">Terakhir dimainkan</dt>
                <dd className="font-bold text-ink">{formatLastPlayed(slot.lastPlayedAt)}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-muted">Durasi</dt>
                <dd className="font-bold text-ink">{formatPlaytime(slot.playtimeMs)}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-muted">Progress</dt>
                <dd className="font-bold text-ink">{completion}%</dd>
              </div>
            </dl>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-mint" role="progressbar" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100} aria-label={`Progress ${completion}%`}>
              <div className="h-full rounded-full bg-leaf transition-[width] duration-500" style={{ width: `${completion}%` }} />
            </div>

            {mismatch ? (
              <p className="mt-3 rounded-control border border-market/30 bg-market-soft p-3 font-body text-sm text-ink" role="note">
                Slot ini milik <strong>{modeLabel(displayMode)}</strong>. Tidak dapat dimuat ke <strong>{modeLabel(requestedMode)}</strong> agar progres tidak tercampur.
              </p>
            ) : null}

            <div className="mt-5 grid gap-2">
              <button
                type="button"
                disabled={mismatch}
                onClick={() => onContinue(slot)}
                className="min-h-12 rounded-control bg-forest px-5 py-3 font-body font-bold text-paper shadow-[0_3px_0_0_var(--color-forest-dark)] transition-all hover:bg-forest-dark focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-45"
              >
                {continueLabel}
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(slot)}
                className="min-h-11 rounded-control border border-border bg-paper px-5 py-2.5 font-body font-bold text-ink transition-colors hover:border-market hover:bg-market-soft focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
                aria-label={`Hapus slot ${slot.id.replace("slot-", "")}`}
              >
                Hapus simpanan…
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-3 font-body text-sm leading-relaxed text-muted">
              Slot ini kosong. Simpan perjalanan {modeLabel(requestedMode)} di sini tanpa menyentuh slot lain.
            </p>
            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={() => onStart(slot)}
                className="min-h-12 rounded-control bg-forest px-5 py-3 font-body font-bold text-paper shadow-[0_3px_0_0_var(--color-forest-dark)] transition-all hover:bg-forest-dark focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                Permainan baru di slot ini
              </button>
            </div>
          </>
        )}
      </div>
    </article>
  );
}

/**
 * Dedicated game-style save slot selection screen.
 * Shows exactly three slots for the requested mode with clear ownership.
 */
export function SaveSlotsScreen() {
  const navigate = useAppStore((state) => state.navigate);
  const saveSlotMode = useAppStore((state) => state.saveSlotMode);
  const requestedMode: SaveSlotMode = saveSlotMode ?? "mission";

  const [slots, setSlots] = useState<SaveSlot[]>(() => listSlots());
  const [pendingStart, setPendingStart] = useState<SaveSlot | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SaveSlot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => setSlots(listSlots());

  const handleStart = (slot: SaveSlot) => {
    setError(null);
    setPendingStart(slot);
  };

  const confirmStart = () => {
    if (!pendingStart) return;
    const ok = startNewGameInSlot(pendingStart.id as SaveSlotId, requestedMode);
    setPendingStart(null);
    if (!ok) setError("Gagal membuat permainan baru. Periksa penyimpanan browser lalu coba lagi.");
  };

  const handleContinue = (slot: SaveSlot) => {
    setError(null);
    const ok = continueSlot(slot.id as SaveSlotId, requestedMode);
    if (!ok) {
      setError("Slot tidak cocok dengan mode yang dipilih. Pilih slot lain.");
    }
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteSlotById(pendingDelete.id as SaveSlotId);
    setPendingDelete(null);
    refresh();
  };

  const subtitle = useMemo(
    () =>
      requestedMode === "story"
        ? "Pilih slot untuk petualanganmu di Verdantia. Setiap slot terikat pada satu mode."
        : "Pilih slot untuk kampanye Nusantaramu. Slot misi dan slot cerita selalu terpisah.",
    [requestedMode],
  );

  return (
    <main className="min-h-[calc(100vh-64px)] bg-[linear-gradient(180deg,#e7f1df,#fafbf3)] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <button
          type="button"
          onClick={() => navigate("menu")}
          className="rounded-full border border-border bg-paper px-4 py-2 font-body font-bold text-ink shadow-sm transition-colors hover:bg-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          ← Kembali ke Menu
        </button>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="font-body text-sm font-extrabold uppercase tracking-[0.16em] text-leaf">
              {modeLabel(requestedMode)}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">Pilih Slot Simpanan</h1>
            <p className="mt-2 max-w-2xl font-body leading-relaxed text-muted">{subtitle}</p>
          </div>
          <span className="rounded-full border border-border bg-paper px-3 py-1.5 font-body text-xs font-bold text-muted">
            3 slot · Tersimpan otomatis di browser ini
          </span>
        </div>

        {error ? (
          <p role="alert" className="mt-5 rounded-control border border-red-200 bg-red-50 p-4 font-body text-sm font-bold text-red-800">
            {error}
          </p>
        ) : null}

        <div className="mt-6 rounded-card border border-border bg-paper p-3 shadow-card sm:p-4">
          <SaveSlotsArtwork
            variant={requestedMode}
            className="h-40 w-full rounded-panel sm:h-52"
          />
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {slots.map((slot) => (
            <SlotCard
              key={slot.id}
              slot={slot}
              requestedMode={requestedMode}
              onStart={handleStart}
              onContinue={handleContinue}
              onRequestDelete={(value) => setPendingDelete(value)}
            />
          ))}
        </div>

        <p className="mt-6 rounded-card border border-water/20 bg-water-soft p-4 font-body text-sm leading-relaxed text-ink">
          <strong>Slot terikat mode.</strong> Slot Misi hanya bisa dibuka dari Misi, dan slot Cerita hanya dari Story Mode. Menghapus satu slot tidak memengaruhi slot lain.
        </p>
      </div>

      <ConfirmDialog
        open={pendingStart !== null}
        title="Mulai permainan baru?"
        body={
          pendingStart
            ? `Slot ${pendingStart.id.replace("slot-", "")} akan dibuat untuk ${modeLabel(requestedMode)} dan menjadi simpanan aktif. Slot lain tidak diubah.`
            : ""
        }
        warning="Permainan baru di slot ini akan menggantikan isi slot kosong. Mulai?"
        confirmLabel="Mulai permainan baru"
        cancelLabel="Batal"
        onConfirm={confirmStart}
        onCancel={() => setPendingStart(null)}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus simpanan ini?"
        body={
          pendingDelete
            ? `Slot ${pendingDelete.id.replace("slot-", "")} (${modeLabel(pendingDelete.mode ?? requestedMode)}) akan dihapus permanen. Tindakan ini tidak dapat dibatalkan dan tidak memengaruhi slot lain.`
            : ""
        }
        warning="Penghapusan bersifat permanen. Pastikan kamu benar-benar ingin menghapus simpanan ini."
        confirmLabel="Ya, hapus simpanan"
        cancelLabel="Batal"
        tone="danger"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </main>
  );
}
