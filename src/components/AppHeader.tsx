import { useState } from "react";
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

function GearIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function BookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

/** Global navigation with official product logo and quick-access icon buttons. */
export function AppHeader({ currentScreen }: AppHeaderProps) {
  const navigate = useAppStore((state) => state.navigate);
  const openSettings = useAppStore((state) => state.openSettings);
  const openJournal = useAppStore((state) => state.openJournal);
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

        {/* Quick-access icon buttons — visible on all sizes */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={openJournal}
            aria-label="Jurnal Petualangan"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-control text-forest hover:bg-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <BookIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={openSettings}
            aria-label="Pengaturan"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-control text-forest hover:bg-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <GearIcon className="h-5 w-5" />
          </button>

          {/* Mobile hamburger */}
          <button
            type="button"
            className="grid min-h-11 min-w-11 place-items-center rounded-control border border-border text-forest hover:bg-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest md:hidden"
            aria-label={menuOpen ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span aria-hidden="true" className="text-xl">{menuOpen ? "×" : "☰"}</span>
          </button>
        </div>

        <nav
          className={`${menuOpen ? "flex" : "hidden"} absolute left-0 right-0 top-full border-b border-border bg-paper p-3 shadow-lg md:static md:flex md:border-0 md:bg-transparent md:p-0 md:shadow-none`}
          aria-label="Navigasi utama"
        >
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
          </ul>
        </nav>
      </div>
    </header>
  );
}
