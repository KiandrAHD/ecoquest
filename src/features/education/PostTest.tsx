import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { POST_TEST } from "@/data/assessment";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { AssessmentForm } from "./AssessmentForm";

/**
 * Post-test screen. It measures the same outcomes as the pre-test after all three
 * missions. If the missions are not complete yet, the honest state is shown
 * instead of letting the player skip ahead.
 */
export function PostTest() {
  const navigate = useAppStore((state) => state.navigate);
  const progression = useGameStore((state) => state.progression);
  const allCompleted = MISSION_DEFINITIONS.every(
    (definition) => progression.missions[definition.id]?.status === "completed",
  );

  if (!allCompleted) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-card border border-border bg-paper p-6">
          <p className="font-body text-xs font-bold uppercase tracking-wide text-leaf">Post-Test</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-ink">Belum bisa dimulai</h1>
          <p className="mt-3 font-body text-sm text-muted">
            Post-test tersedia setelah ketiga misi selesai. Selesaikan Mission 01, 02, dan 03 terlebih
            dahulu agar perbandingan skor mencerminkan seluruh materi.
          </p>
          <PrimaryButton className="mt-5" onClick={() => navigate("mission-select")}>
            Kembali ke Pilih Misi
          </PrimaryButton>
        </div>
      </main>
    );
  }

  return (
    <AssessmentForm
      definition={POST_TEST}
      continueLabel="Lihat Laporan Belajar"
      onContinue={() => navigate("learning-report")}
      onCancel={() => navigate("world-map")}
      cancelLabel="Kembali ke Peta Dunia"
    />
  );
}