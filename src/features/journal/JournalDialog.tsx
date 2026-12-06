import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { Badge } from "@/components/ui/Badge";
import { EcoMascot } from "@/components/ui/EcoMascot";
import { MISSIONS } from "@/data/missions";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { evaluateMissionCompletion } from "@/engine/mission";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import type { DiscoveryEntry, InteractableType } from "@/types";
import type { ReflectionEntry } from "@/domain/types";

const TYPE_META: Record<InteractableType, { label: string; icon: string }> = {
  clue: { label: "Petunjuk", icon: "⌕" },
  knowledge: { label: "Pengetahuan", icon: "◈" },
  npc: { label: "Warga", icon: "☺" },
  community: { label: "Komunitas", icon: "⌂" },
  eco: { label: "ECO", icon: "❧" },
};

function formatDiscoveryTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

function DiscoveryRow({ entry }: { entry: DiscoveryEntry }) {
  const meta = TYPE_META[entry.type] ?? TYPE_META.clue;
  const mission = entry.missionId ? MISSIONS.find((item) => item.id === entry.missionId) : undefined;
  return (
    <li className="flex items-start gap-3 rounded-control border border-border bg-paper p-3">
      <span
        aria-hidden="true"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mint font-display text-lg text-forest"
      >
        {meta.icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-body text-sm font-bold text-ink">{entry.label}</p>
        <p className="font-body text-xs text-muted">
          {meta.label}
          {mission ? ` · Misi 0${mission.number}` : ""} · {formatDiscoveryTime(entry.at)}
        </p>
      </div>
      <span className="rounded-badge bg-mint px-2 py-0.5 font-body text-xs font-bold text-forest">Ditemukan</span>
    </li>
  );
}

/**
 * Adventure journal: a discovery log backed by real exploration state plus an
 * honest progress/storage summary. It never claims mission completion that the
 * domain state does not contain.
 */
export function JournalDialog() {
  const open = useAppStore((state) => state.journalOpen);
  const journalFocus = useAppStore((state) => state.journalFocus);
  const closeJournal = useAppStore((state) => state.closeJournal);
  const navigate = useAppStore((state) => state.navigate);
  const discoveries = useAppStore((state) => state.discoveries);
  const lastSavedAt = useAppStore((state) => state.lastSavedAt);
  const resetProgress = useAppStore((state) => state.resetProgress);
  const resetGameProgress = useGameStore((state) => state.resetMissionProgressOnly);
  const progression = useGameStore((state) => state.progression);
  const gameLastSavedAt = useGameStore((state) => state.lastSavedAt);
  const decisionHistory = useGameStore((state) => state.decisionHistory);
  const reflections = useGameStore((state) => state.reflections);
  const addReflection = useGameStore((state) => state.addReflection);
  const selectedMissionId = useAppStore((state) => state.selectedMissionId);
  const learning = useGameStore((state) => state.learning);
  const miniGames = useGameStore((state) => state.miniGames);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [reflectionText, setReflectionText] = useState("");
  const [reflectionFeedback, setReflectionFeedback] = useState<string | null>(null);
  const [closeAfterReflection, setCloseAfterReflection] = useState(false);
  const reflectionRef = useRef<HTMLTextAreaElement>(null);

  const activeMissionId =
    selectedMissionId ??
    (Object.values(progression.missions).find((mission) => mission.status === "in-progress")?.missionId ?? null);
  const missionReflections = activeMissionId
    ? reflections.filter((entry) => entry.missionId === activeMissionId)
    : [];
  // Prompt refleksi berasal dari data misi aktif, bukan teks generik misi 01.
  const reflectionGuidance = activeMissionId
    ? getMissionDefinition(activeMissionId)?.guidance?.reflection
    : undefined;

  // Guidance opens the journal at the reflection form instead of the (long) log.
  useEffect(() => {
    if (!open || journalFocus !== "reflection") return;
    const frame = requestAnimationFrame(() => {
      reflectionRef.current?.scrollIntoView?.({ block: "center" });
      reflectionRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, journalFocus]);

  const submitReflection = (): void => {
    if (!activeMissionId) return;
    const definition = getMissionDefinition(activeMissionId);
    const mission = progression.missions[activeMissionId];
    if (!definition || !mission) return;

    // Evaluate with the pending entry too. Store settlement runs after
    // addReflection, but this gives useful feedback before the modal closes.
    const pendingReflection: ReflectionEntry = {
      id: "pending-reflection",
      missionId: activeMissionId,
      text: reflectionText.trim(),
      createdAt: new Date().toISOString(),
    };
    const completion = evaluateMissionCompletion(
      mission,
      definition,
      learning,
      [...reflections, pendingReflection],
      miniGames,
    );
    addReflection(reflectionText, activeMissionId);
    setReflectionText("");
    setCloseAfterReflection(completion.completed);
    setReflectionFeedback(
      completion.completed
        ? "Refleksi tersimpan. Semua syarat terpenuhi; membuka ringkasan misi."
        : `Refleksi tersimpan. Misi belum selesai: ${completion.missingRequirements.join(" ")}`,
    );
  };

  // Only close automatically when the reflection really completed the mission.
  // Otherwise keep feedback visible and let the player return to the next task.
  useEffect(() => {
    if (!closeAfterReflection) return;
    const timer = setTimeout(() => {
      setCloseAfterReflection(false);
      setReflectionFeedback(null);
      closeJournal();
    }, 900);
    return () => clearTimeout(timer);
  }, [closeAfterReflection, closeJournal]);

  const goToMap = (): void => {
    closeJournal();
    navigate("world-map");
  };

  const savedLabel = gameLastSavedAt
    ? `Progres game tersimpan · ${new Date(gameLastSavedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
    : lastSavedAt
      ? `Jurnal tersimpan lokal · ${new Date(lastSavedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
      : "Belum ada progres tersimpan";

  return (
    <>
      <Modal
        open={open}
        onClose={closeJournal}
        title="Jurnal Petualangan"
        description="Catatan penemuan dari eksplorasi Nusantara Valley."
        size="lg"
        footer={
          <>
            <p className="mr-auto font-body text-xs text-muted" aria-live="polite">
              {savedLabel}
            </p>
            {discoveries.length > 0 ? (
              <SecondaryButton variant="outline" onClick={() => setConfirmingClear(true)}>
                Hapus jurnal
              </SecondaryButton>
            ) : null}
            <SecondaryButton variant="outline" onClick={closeJournal}>
              Tutup
            </SecondaryButton>
          </>
        }
      >
        <div className="space-y-6">
          <section aria-labelledby="journal-discoveries-title">
            <div className="flex items-baseline justify-between gap-3">
              <h3 id="journal-discoveries-title" className="font-display text-lg font-bold text-ink">
                Log Penemuan
              </h3>
              <span className="font-body text-xs font-bold text-muted">{discoveries.length} objek</span>
            </div>

            {discoveries.length === 0 ? (
              <div className="mt-3 flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-cream/60 p-6 text-center sm:flex-row sm:text-left">
                <EcoMascot size={64} mood="hint" />
                <div>
                  <p className="font-body font-bold text-ink">Jurnal masih kosong</p>
                  <p className="mt-1 font-body text-sm text-muted">
                    Dekati warga, saluran air, atau papan ECO di dunia misi. Setiap objek yang diperiksa akan
                    tercatat di sini dan tersimpan lokal.
                  </p>
                  <PrimaryButton className="mt-3" size="sm" onClick={goToMap}>
                    Buka Peta Dunia <span aria-hidden="true">→</span>
                  </PrimaryButton>
                </div>
              </div>
            ) : (
              <ul className="mt-3 grid gap-2">
                {discoveries.map((entry) => (
                  <DiscoveryRow key={entry.id} entry={entry} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="journal-missions-title">
            <h3 id="journal-missions-title" className="font-display text-lg font-bold text-ink">
              Ringkasan Misi
            </h3>
            <p className="mt-1 font-body text-xs text-muted">
              Status misi berasal dari progres game yang tersimpan. Misi terbuka berurutan sesuai pencapaian.
            </p>
            <ul className="mt-3 grid gap-2">
              {MISSIONS.map((mission) => {
                const status = progression.missions[mission.id]?.status ?? "locked";
                return (
                  <li
                    key={mission.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-paper p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-body text-xs font-bold text-muted">MISI 0{mission.number}</p>
                      <p className="font-body text-sm font-bold text-ink">{mission.titleIndonesia}</p>
                    </div>
                    <Badge status={status === "in-progress" ? "active" : status} />
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="journal-decisions-title">
            <div className="flex items-baseline justify-between gap-3">
              <h3 id="journal-decisions-title" className="font-display text-lg font-bold text-ink">Jurnal Keputusan</h3>
              <span className="font-body text-xs font-bold text-muted">{decisionHistory.length} diterapkan</span>
            </div>
            {decisionHistory.length === 0 ? (
              <p className="mt-2 font-body text-sm text-muted">Belum ada keputusan kota yang diterapkan.</p>
            ) : (
              <ul className="mt-3 grid gap-2">
                {decisionHistory.slice().reverse().map((entry) => (
                  <li key={entry.id} className="rounded-control border border-border bg-paper p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-body text-sm font-bold text-ink">{entry.title}</p>
                      <span className="rounded-badge bg-cream px-2 py-0.5 font-body text-xs font-bold text-forest">{entry.cost} Eco Coins</span>
                    </div>
                    <p className="mt-1 font-body text-xs text-muted">{formatDiscoveryTime(entry.appliedAt)} · {entry.summary}</p>
                    <p className="mt-1 font-body text-xs text-ink">{entry.explanation}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            id="journal-reflection"
            aria-labelledby="journal-reflection-title"
            className={`rounded-control ${journalFocus === "reflection" ? "border border-yellow/70 bg-yellow-soft/40 p-3" : ""}`}
          >
            <h3 id="journal-reflection-title" className="font-display text-lg font-bold text-ink">
              Refleksi Misi
            </h3>
            <p className="mt-1 font-body text-xs text-muted">
              {reflectionGuidance?.instructions ??
                "Tulis apa yang kamu pelajari dari misi ini. Refleksi adalah salah satu syarat menyelesaikan misi."}
            </p>
            {journalFocus === "reflection" ? (
              <p className="mt-2 rounded-control bg-paper px-2 py-1.5 font-body text-[0.68rem] font-bold text-market">
                Tahap refleksi misi ini belum selesai. Jawab pertanyaan di atas untuk membuka penyelesaian misi.
              </p>
            ) : null}
            {missionReflections.length > 0 ? (
              <ul className="mt-3 grid gap-2">
                {missionReflections.map((entry) => (
                  <li key={entry.id} className="rounded-control border border-border bg-paper p-3">
                    <p className="font-body text-sm text-ink">{entry.text}</p>
                    <p className="mt-1 font-body text-xs text-muted">{formatDiscoveryTime(entry.createdAt)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 font-body text-sm text-muted">Belum ada refleksi untuk misi ini.</p>
            )}
            <label htmlFor="journal-reflection-input" className="mt-3 block font-body text-xs font-bold text-ink">
              Tulis refleksi
            </label>
            <textarea
              id="journal-reflection-input"
              ref={reflectionRef}
              value={reflectionText}
              onChange={(event) => setReflectionText(event.target.value)}
              rows={3}
              disabled={!activeMissionId}
              placeholder="Tulis refleksimu: apa yang kamu pelajari dan bagaimana kamu akan menerapkannya?"
              className="mt-1 w-full rounded-control border border-border bg-paper px-3 py-2 font-body text-sm text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:opacity-60"
            />
            <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
              <p className="mr-auto max-w-xl font-body text-xs font-bold text-forest" role="status" aria-live="polite">
                {reflectionFeedback ?? ""}
              </p>
              <PrimaryButton
                size="sm"
                onClick={submitReflection}
                disabled={!activeMissionId || closeAfterReflection || reflectionText.trim().length === 0}
              >
                {closeAfterReflection ? "Tersimpan ✓" : "Simpan Refleksi"}
              </PrimaryButton>
            </div>
          </section>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmingClear}
        title="Hapus seluruh progres?"
        body="Semua catatan penemuan, Eco Coins, indikator kota, dan progres misi akan dihapus dari perangkat ini."
        warning="Tindakan ini tidak dapat dibatalkan. Pengaturan aplikasi tidak terpengaruh."
        confirmLabel="Ya, reset progres"
        tone="danger"
        onConfirm={() => {
          resetProgress();
          resetGameProgress();
          setConfirmingClear(false);
        }}
        onCancel={() => setConfirmingClear(false)}
      />
    </>
  );
}