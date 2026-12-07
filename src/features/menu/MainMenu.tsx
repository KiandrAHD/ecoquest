import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { GameModeCard } from "@/features/menu/GameModeCard";
import { CampaignIllustration, StoryIllustration } from "@/features/menu/ModeIllustrations";
import { listSlots } from "@/features/save-slots/saveSlotActions";

/** Total authored missions in the EcoQuest campaign. */
const CAMPAIGN_MISSION_COUNT = 6;

/**
 * Main menu: two visually equal game-mode feature cards.
 *
 * Campaign and Story are separate experiences with separate save slots. Both
 * cards open the existing three-slot selection flow and never start gameplay
 * directly, so mode-specific save isolation is preserved.
 */
export function MainMenu() {
  const openSaveSlots = useAppStore((state) => state.openSaveSlots);
  const openSettings = useAppStore((state) => state.openSettings);
  const navigate = useAppStore((state) => state.navigate);
  const progress = useGameStore((state) => state.progression);
  const completions = useGameStore((state) => state.missionCompletions);
  const storyMode = useGameStore((state) => state.storyMode);

  const missionProgress = Object.values(progress.missions);
  const campaignCompleted = missionProgress.filter((mission) => mission.status === "completed").length;
  const campaignInProgress = missionProgress.some(
    (mission) => mission.status === "in-progress" || mission.status === "completed",
  );
  const campaignAllDone = campaignCompleted >= CAMPAIGN_MISSION_COUNT || completions.length >= CAMPAIGN_MISSION_COUNT;
  const storySlotExists = listSlots().some((slot) => slot.mode === "story" && slot.state !== null);
  const resumableStory = storyMode.status !== "not-started" || storySlotExists;

  const campaignStatus = campaignAllDone
    ? "SELESAI"
    : campaignInProgress || completions.length > 0
      ? "KAMPANYE BERJALAN"
      : "6 MISI";
  const storyStatus = storyMode.status === "completed"
    ? "COMPLETED"
    : resumableStory
      ? "STORY IN PROGRESS"
      : "NEW ADVENTURE";

  return (
    <main className="relative flex min-h-[calc(100vh-64px)] items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#fff0bf_0%,transparent_30%),linear-gradient(180deg,#e7f1df,#fafbf3)] px-4 py-10 sm:px-6 sm:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute -left-20 bottom-0 h-72 w-96 rounded-[50%] bg-leaf/15 blur-2xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-20 h-72 w-96 rounded-[50%] bg-water/10 blur-2xl" />

      <div className="relative mx-auto w-full max-w-5xl">
        <div className="rounded-card border border-border bg-paper/95 p-6 text-center shadow-[0_24px_70px_-32px_rgba(22,74,50,.42)] sm:p-8">
          <img src="/assets/branding/ecoquest-logo.png" alt="ECOQUEST" className="mx-auto h-16 w-40 object-contain sm:h-20 sm:w-44" />
          <p className="mt-3 font-body text-sm font-extrabold tracking-[0.14em] text-leaf">SELAMAT DATANG, YOUNG FUTURE ARCHITECT</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">Pilih petualanganmu</h1>
          <p className="mx-auto mt-3 max-w-xl font-body leading-relaxed text-muted">
            Dua pengalaman berbeda dalam satu dunia. Pilih mode misi yang terstruktur, atau jelajahi cerita bebas di Verdantia.
          </p>
        </div>

        <div className="mt-6 grid items-stretch gap-4 md:grid-cols-2">
          <GameModeCard
            variant="campaign"
            statusLabel={campaignStatus}
            eyebrow="Nusantara Valley"
            title="ECOQUEST CAMPAIGN"
            subtitle="Misi & Simulasi Lingkungan"
            description="Selesaikan enam misi lingkungan, pelajari tantangan nyata, dan bangun masa depan Nusantara Valley."
            ctaLabel={campaignAllDone || campaignInProgress ? "Lanjutkan Campaign" : "Mulai Campaign"}
            onOpen={() => openSaveSlots("mission")}
            stats={campaignCompleted > 0 ? [`${campaignCompleted}/${CAMPAIGN_MISSION_COUNT} misi selesai`] : ["6 misi"]}
            illustration={<CampaignIllustration />}
            footnote="Pilih slot simpanan. Progres misi dan simulasi tersimpan terpisah dari Story Mode."
          />
          <GameModeCard
            variant="story"
            statusLabel={storyStatus}
            eyebrow="Petualangan mandiri · Verdantia"
            title="Story Mode"
            subtitle="Petualangan Verdantia"
            description="Jelajahi dunia, temui karakter, pecahkan misteri, dan bentuk masa depan melalui pilihanmu."
            ctaLabel={resumableStory ? "Lanjutkan Story" : "Mulai Petualangan"}
            onOpen={() => openSaveSlots("story")}
            stats={storyMode.completedQuestIds.length > 0 ? [`${storyMode.completedQuestIds.length} misi cerita`] : []}
            illustration={<StoryIllustration />}
            footnote="Klik untuk memilih slot. Petualanganmu dimulai di Greenhaven Village."
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <SecondaryButton variant="outline" size="lg" onClick={() => navigate("how-to-play")}>
            Cara Bermain <span aria-hidden="true">·</span> Tutorial &amp; kontrol
          </SecondaryButton>
          <SecondaryButton variant="outline" size="lg" onClick={openSettings}>
            Pengaturan
          </SecondaryButton>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-panel border border-water/20 bg-water-soft p-4 text-left">
          <span aria-hidden="true" className="text-xl">💾</span>
          <p className="font-body text-sm leading-relaxed text-ink">
            <strong>Save lokal:</strong> penemuan jurnal, progres misi, keputusan, refleksi, dan hasil pre-test/post-test tersimpan di browser ini. Slot Misi dan slot Cerita selalu terpisah. Tidak ada sinkronisasi cloud.
          </p>
        </div>
      </div>
    </main>
  );
}
