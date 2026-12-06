import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { hasResumableProgress } from "@/data/tutorialContent";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { StoryModeHeroCard } from "@/features/menu/StoryModeHeroCard";
import { listSlots } from "@/features/save-slots/saveSlotActions";

/** Main menu: clear first-run path plus safe continuation for an existing campaign. */
export function MainMenu() {
  const navigate = useAppStore((state) => state.navigate);
  const openSaveSlots = useAppStore((state) => state.openSaveSlots);
  const openSettings = useAppStore((state) => state.openSettings);
  const progress = useGameStore((state) => state.progression);
  const completions = useGameStore((state) => state.missionCompletions);
  const storyMode = useGameStore((state) => state.storyMode);
  const storySlotExists = listSlots().some((slot) => slot.mode === "story" && slot.state !== null);
  const resumableStory = storyMode.status !== "not-started" || storySlotExists;
  const storyStatus: "NEW ADVENTURE" | "STORY IN PROGRESS" | "COMPLETED" =
    storyMode.status === "completed"
      ? "COMPLETED"
      : resumableStory
        ? "STORY IN PROGRESS"
        : "NEW ADVENTURE";
  const resumable = hasResumableProgress({
    missionCompletions: completions.length,
    hasInProgressOrCompleted: Object.values(progress.missions).some(
      (mission) => mission.status === "in-progress" || mission.status === "completed",
    ),
  });

  return (
    <main className="relative flex min-h-[calc(100vh-64px)] items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#fff0bf_0%,transparent_30%),linear-gradient(180deg,#e7f1df,#fafbf3)] px-4 py-12 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute -left-20 bottom-0 h-72 w-96 rounded-[50%] bg-leaf/15 blur-2xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-20 h-72 w-96 rounded-[50%] bg-water/10 blur-2xl" />
      <div className="relative mx-auto w-full max-w-xl rounded-card border border-border bg-paper/95 p-7 text-center shadow-[0_24px_70px_-32px_rgba(22,74,50,.42)] sm:p-10">
        <img src="/assets/branding/ecoquest-logo.png" alt="ECOQUEST" className="mx-auto h-20 w-44 object-contain" />
        <p className="mt-3 font-body text-sm font-extrabold tracking-[0.14em] text-leaf">SELAMAT DATANG, YOUNG FUTURE ARCHITECT</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-ink">Siap membantu Nusantara Valley?</h1>
        <p className="mx-auto mt-4 max-w-md font-body leading-relaxed text-muted">Temukan masalah, pelajari pilihan, dan bantu kota fiktif ini mengambil langkah menuju masa depan yang lebih baik.</p>
        <div className="mt-8 grid gap-3">
          <PrimaryButton size="lg" onClick={() => openSaveSlots("mission")}>Mulai Permainan <span aria-hidden="true">→</span></PrimaryButton>
          {resumable ? <SecondaryButton variant="outline" size="lg" onClick={() => openSaveSlots("mission")}>Lanjutkan Permainan</SecondaryButton> : null}
          <StoryModeHeroCard
            statusLabel={storyStatus}
            ctaLabel={resumableStory ? "Lanjutkan Story" : "Mulai Petualangan"}
            onOpen={() => openSaveSlots("story")}
          />
          <SecondaryButton variant="outline" onClick={() => navigate("how-to-play")}>Cara Bermain <span aria-hidden="true">·</span> Tutorial & kontrol</SecondaryButton>
          <SecondaryButton variant="ghost" onClick={openSettings}>Pengaturan</SecondaryButton>
        </div>
        <div className="mt-6 flex items-start gap-3 rounded-panel border border-water/20 bg-water-soft p-4 text-left"><span aria-hidden="true" className="text-xl">💾</span><p className="font-body text-sm leading-relaxed text-ink"><strong>Save lokal:</strong> penemuan jurnal, progres misi, keputusan, refleksi, dan hasil pre-test/post-test tersimpan di browser ini. Tidak ada sinkronisasi cloud.</p></div>
      </div>
    </main>
  );
}
