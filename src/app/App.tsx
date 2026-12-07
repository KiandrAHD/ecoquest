import { Suspense, lazy } from "react";
import { AppProviders } from "@/app/AppProviders";
import { AppHeader } from "@/components/AppHeader";
import { HowToPlay } from "@/features/learning/HowToPlay";
import { LandingPage } from "@/features/landing/LandingPage";
import { MainMenu } from "@/features/menu/MainMenu";
import { MissionSelect } from "@/features/missions/MissionSelect";
import { DistrictDetailPage } from "@/features/districts/DistrictDetailPage";
import { JournalDialog } from "@/features/journal/JournalDialog";
import { PreTest } from "@/features/education/PreTest";
import { PostTest } from "@/features/education/PostTest";
import { LearningReport } from "@/features/education/LearningReport";
import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { useAppStore } from "@/stores/appStore";
import { StoryModeScreen } from "@/features/story-mode/StoryModeScreen";
import { StoryErrorBoundary } from "@/features/story-mode/StoryErrorBoundary";
import { SaveSlotsScreen } from "@/features/save-slots/SaveSlotsScreen";

/**
 * Phaser is only needed by the world map and the mission world. Both screens
 * are code-split so the landing page never downloads the game runtime.
 */
const WorldMap = lazy(() =>
  import("@/features/world-map/WorldMap").then((module) => ({ default: module.WorldMap })),
);
const GamePrototype = lazy(() =>
  import("@/features/missions/GamePrototype").then((module) => ({ default: module.GamePrototype })),
);

function ScreenLoading({ label }: { label: string }) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center px-4">
      <div role="status" className="flex items-center gap-3 rounded-card border border-border bg-paper px-5 py-4">
        <span
          aria-hidden="true"
          className="h-5 w-5 animate-spin rounded-full border-2 border-forest border-t-transparent"
        />
        <p className="font-body text-sm font-semibold text-ink">{label}</p>
      </div>
    </div>
  );
}

export function App() {
  const screen = useAppStore((state) => state.screen);
  const showHeader = screen !== "game-prototype" && screen !== "story-mode";
  const page = {
    landing: <LandingPage />,
    menu: <MainMenu />,
    "how-to-play": <HowToPlay />,
    "world-map": (
      <Suspense fallback={<ScreenLoading label="Memuat peta Nusantara Valley..." />}>
        <WorldMap />
      </Suspense>
    ),
    "district-detail": <DistrictDetailPage />,
    "district-mission": <MissionSelect mode="district" />,
    "mission-select": <MissionSelect />,
    "pre-test": <PreTest />,
    "post-test": <PostTest />,
    "learning-report": <LearningReport />,
    "story-mode": (
      <StoryErrorBoundary onReturnToMenu={() => useAppStore.getState().navigate("menu")}>
        <StoryModeScreen />
      </StoryErrorBoundary>
    ),
    "save-slots": <SaveSlotsScreen mode="mission" />,
    "campaign-save-slots": <SaveSlotsScreen mode="mission" />,
    "story-save-slots": <SaveSlotsScreen mode="story" />,
    "game-prototype": (
      <Suspense fallback={<ScreenLoading label="Memuat dunia misi..." />}>
        <GamePrototype />
      </Suspense>
    ),
  }[screen];

  return (
    <AppProviders>
      <div className="min-h-screen bg-cream text-ink">
        {showHeader ? <AppHeader currentScreen={screen} /> : null}
        {page}
      </div>
      <SettingsDialog />
      <JournalDialog />
    </AppProviders>
  );
}