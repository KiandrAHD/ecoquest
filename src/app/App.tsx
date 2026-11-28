import { AppHeader } from "@/components/AppHeader";
import { GamePrototype } from "@/features/missions/GamePrototype";
import { MissionSelect } from "@/features/missions/MissionSelect";
import { HowToPlay } from "@/features/learning/HowToPlay";
import { LandingPage } from "@/features/landing/LandingPage";
import { MainMenu } from "@/features/menu/MainMenu";
import { WorldMap } from "@/features/world-map/WorldMap";
import { useAppStore } from "@/stores/appStore";

export function App() {
  const screen = useAppStore((state) => state.screen);
  const showHeader = screen !== "game-prototype";
  const page = {
    landing: <LandingPage />,
    menu: <MainMenu />,
    "how-to-play": <HowToPlay />,
    "world-map": <WorldMap />,
    "mission-select": <MissionSelect />,
    "game-prototype": <GamePrototype />,
  }[screen];

  return <div className="min-h-screen bg-cream text-ink">{showHeader ? <AppHeader currentScreen={screen} /> : null}{page}</div>;
}
