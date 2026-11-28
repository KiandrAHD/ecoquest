import { useState } from "react";
import type { ScreenId } from "@/types";
import { useAppStore } from "@/stores/appStore";
import { PrimaryButton } from "@/components/ui/PrimaryButton";

interface AppHeaderProps {
  currentScreen: ScreenId;
}

const NAV_ITEMS: Array<{ id: ScreenId; label: string }> = [
  { id: "landing", label: "Beranda" },
  { id: "world-map", label: "Jelajahi Dunia" },
  { id: "how-to-play", label: "Cara Bermain" },
];

/** Global navigation with official product logo. */
export function AppHeader({ currentScreen }: AppHeaderProps) {
  const navigate = useAppStore((state) => state.navigate);
  const [menuOpen, setMenuOpen] = useState(false);
  const go = (screen: ScreenId): void => {
    navigate(screen);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={() => go("landing")}
          className="group flex min-h-11 items-center gap-2 rounded-control pr-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
          aria-label="ECOQUEST — kembali ke beranda"
        >
          <img
            src="/assets/branding/ecoquest-logo.png"
            alt=""
            className="h-10 w-16 object-contain transition-transform duration-200 group-hover:scale-105 sm:h-12 sm:w-20"
          />
          <span className="hidden font-display text-xl font-bold tracking-tight text-forest sm:block">ECOQUEST</span>
        </button>

        <button
          type="button"
          className="grid min-h-11 min-w-11 place-items-center rounded-control border border-border text-forest hover:bg-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest md:hidden"
          aria-label={menuOpen ? "Tutup navigasi" : "Buka navigasi"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((value) => !value)}
        >
          <span aria-hidden="true" className="text-xl">{menuOpen ? "×" : "☰"}</span>
        </button>

        <nav className={`${menuOpen ? "flex" : "hidden"} absolute left-0 right-0 top-full border-b border-border bg-paper p-3 shadow-lg md:static md:flex md:border-0 md:bg-transparent md:p-0 md:shadow-none`} aria-label="Navigasi utama">
          <ul className="flex w-full flex-col gap-1 md:w-auto md:flex-row md:items-center md:gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = item.id === currentScreen;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => go(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`min-h-11 w-full rounded-control px-3 py-2 text-left font-body text-sm font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest md:w-auto md:text-center ${
                      isActive ? "bg-mint text-forest" : "text-muted hover:bg-mint hover:text-forest"
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
            <li className="mt-1 md:ml-2 md:mt-0">
              <PrimaryButton size="sm" className="w-full md:w-auto" onClick={() => go("menu")}>
                Mulai Petualangan
              </PrimaryButton>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
