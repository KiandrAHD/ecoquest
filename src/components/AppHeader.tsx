import type { ScreenId } from "@/types";
import { useAppStore } from "@/stores/appStore";

interface AppHeaderProps {
  currentScreen: ScreenId;
}

const NAV_ITEMS: Array<{ id: ScreenId; label: string }> = [
  { id: "landing", label: "Beranda" },
  { id: "world-map", label: "Jelajahi Dunia" },
  { id: "how-to-play", label: "Cara Bermain" },
];

export function AppHeader({ currentScreen }: AppHeaderProps) {
  const navigate = useAppStore((state) => state.navigate);

  return (
    <header className="bg-paper/90 backdrop-blur border-b border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => navigate("landing")}
          className="flex items-center gap-2 rounded-control focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
          aria-label="ECOQUEST — kembali ke beranda"
        >
          <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-badge bg-forest font-display text-lg font-bold text-paper">
            E
          </span>
          <span className="font-display text-xl font-bold text-forest">ECOQUEST</span>
        </button>

        <nav aria-label="Navigasi utama">
          <ul className="flex flex-wrap items-center gap-1 sm:gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = item.id === currentScreen;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => navigate(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`rounded-control px-3 py-2 font-body text-sm font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                      isActive ? "bg-mint text-forest" : "text-muted hover:bg-mint hover:text-forest"
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
