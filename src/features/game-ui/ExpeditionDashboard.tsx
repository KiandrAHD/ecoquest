import { JournalIcon, TargetIcon } from "@/components/ui/Icons";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { summarizeInspection } from "@/engine/mission";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import type { MissionId } from "@/types";

interface ExpeditionDashboardProps {
  missionId: MissionId;
  missionTitle: string;
  missionStatus: string;
  showInteractionPrompts: boolean;
  onOpenJournal: () => void;
}

function statusText(status: string, paused: boolean): string {
  if (paused) return "Dijeda";
  if (status === "ready") return "Siap menjelajah";
  if (status === "error") return "Terjadi masalah";
  if (status === "completed") return "Selesai";
  return "Memuat dunia…";
}

/** Functional below-canvas expedition summary. No duplicated progress values. */
export function ExpeditionDashboard({ missionId, missionTitle, missionStatus, showInteractionPrompts, onOpenJournal }: ExpeditionDashboardProps) {
  const discoveries = useAppStore((state) => state.discoveries);
  const progress = useGameStore((state) => state.progression.missions[missionId]);
  const paused = useAppStore((state) => state.isPaused);
  const lastSavedAt = useAppStore((state) => state.lastSavedAt);
  const entries = discoveries.filter((entry) => !entry.missionId || entry.missionId === missionId);
  const definition = getMissionDefinition(missionId);
  const stats = progress ? summarizeInspection(progress) : { inspected: 0, completed: 0, total: definition?.objectives.length ?? 0 };
  const objectiveTotal = stats.total;
  const visited = stats.inspected;
  const percent = objectiveTotal > 0 ? Math.round((visited / objectiveTotal) * 100) : 0;
  const saveLabel = lastSavedAt
    ? `Tersimpan ${new Date(lastSavedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
    : "Belum ada penemuan tersimpan";

  return (
    <section aria-label="Dashboard ekspedisi" className="grid gap-3 rounded-card border border-border bg-paper p-4 shadow-sm sm:p-5 lg:grid-cols-[1.1fr_1fr_1fr]">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <TargetIcon className="h-5 w-5 shrink-0 text-leaf" />
          <p className="font-body text-xs font-extrabold tracking-[0.12em] text-leaf">INVESTIGASI</p>
        </div>
        <h2 className="mt-1 font-display text-lg font-bold text-ink">{missionTitle}</h2>
        <div className="mt-3 flex items-end justify-between gap-3">
          <span className="font-body text-sm text-muted">Objek ditemukan</span>
          <strong className="font-display text-2xl text-forest">{visited}/{objectiveTotal}</strong>
        </div>
        <ProgressBar value={visited} max={Math.max(objectiveTotal, 1)} label={`Investigasi ${visited} dari ${objectiveTotal}`} className="mt-2" barClassName="bg-leaf" />
        <p className="mt-1 font-body text-xs text-muted">{percent}% selesai · {statusText(missionStatus, paused)}</p>
      </div>

      <div className="border-t border-border pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
        <div className="flex items-center justify-between gap-2">
          <p className="font-body text-xs font-extrabold tracking-[0.12em] text-leaf">PENEMUAN TERBARU</p>
          <JournalIcon className="h-4 w-4 text-muted" />
        </div>
        {entries.length > 0 ? (
          <ul className="mt-2 space-y-1">
            {entries.slice(0, 3).map((entry) => (
              <li key={entry.id} className="flex items-center gap-2 font-body text-sm text-ink"><span aria-hidden="true" className="text-leaf">✓</span><span className="min-w-0 truncate">{entry.label}</span></li>
            ))}
          </ul>
        ) : <p className="mt-2 font-body text-sm text-muted">Belum ada objek diperiksa.</p>}
        <SecondaryButton variant="ghost" size="sm" className="mt-2" onClick={onOpenJournal}>Buka Jurnal</SecondaryButton>
      </div>

      <div className="border-t border-border pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
        <p className="font-body text-xs font-extrabold tracking-[0.12em] text-leaf">PANDUAN EKSPEDISI</p>
        <p className="mt-2 font-body text-sm leading-relaxed text-ink">{showInteractionPrompts ? "Dekati objek bertanda, lalu tekan E atau Interaksi untuk memeriksanya." : "Petunjuk interaksi disembunyikan. Gunakan kontrol gerak dan jelajahi area misi."}</p>
        <p className="mt-2 font-body text-xs text-muted">{saveLabel}</p>
      </div>
    </section>
  );
}
