export type SettingsTabId =
  | "general"
  | "appearance"
  | "typography"
  | "audio"
  | "accessibility"
  | "gameplay"
  | "about";

export interface SettingsTab {
  id: SettingsTabId;
  label: string;
  hint: string;
}

const SETTINGS_TABS: ReadonlyArray<SettingsTab> = [
  { id: "general", label: "Umum", hint: "Bahasa dan konfirmasi" },
  { id: "appearance", label: "Tampilan", hint: "Skala antarmuka" },
  { id: "typography", label: "Tipografi", hint: "Font dan ukuran teks" },
  { id: "audio", label: "Audio", hint: "Musik dan efek suara" },
  { id: "accessibility", label: "Aksesibilitas", hint: "Gerak, kontras, kontrol" },
  { id: "gameplay", label: "Gameplay", hint: "Petunjuk dan kamera" },
  { id: "about", label: "Tentang", hint: "Versi dan lisensi" },
];

const ICON_PATHS: Record<SettingsTabId, string> = {
  general: "M4 7h10M18 7h2M4 17h4M12 17h8M14 4v6M8 14v6",
  appearance: "M4 5h16v14H4zM12 5v14M15 9l2 3-2 3",
  typography: "M5 6h14M12 6v13M8 19h8",
  audio: "M4 10v4h3l4 3V7l-4 3H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7 7 0 0 1 0 11",
  accessibility: "M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM4 10h16M12 10v10M8 20l4-6 4 6",
  gameplay: "M7 8h10a5 5 0 0 1 5 5v1a3 3 0 0 1-5 2l-1-1H8l-1 1a3 3 0 0 1-5-2v-1a5 5 0 0 1 5-5zM8 11v3M6.5 12.5h3M16 11h.01M18 13h.01",
  about: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01",
};

export function SettingsTabIcon({ id }: { id: SettingsTabId }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICON_PATHS[id]} />
    </svg>
  );
}

interface SettingsNavigationProps {
  active: SettingsTabId;
  onChange: (tab: SettingsTabId) => void;
}

/**
 * Tab navigation for the settings dialog. Implements the WAI-ARIA tabs pattern:
 * roving tabindex, Left/Right (horizontal) and Up/Down (vertical) move between
 * tabs, Home/End jump to the ends.
 */
export function SettingsNavigation({ active, onChange }: SettingsNavigationProps) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const index = SETTINGS_TABS.findIndex((tab) => tab.id === active);
    let next = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % SETTINGS_TABS.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + SETTINGS_TABS.length) % SETTINGS_TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = SETTINGS_TABS.length - 1;
    else return;
    event.preventDefault();
    const tab = SETTINGS_TABS[next];
    onChange(tab.id);
    const target = event.currentTarget.querySelector<HTMLButtonElement>(`#settings-tab-${tab.id}`);
    target?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Kategori pengaturan"
      aria-orientation="vertical"
      onKeyDown={handleKeyDown}
      className="-mx-1 flex gap-1 overflow-x-auto pb-1 md:mx-0 md:flex-col md:overflow-visible md:pb-0"
    >
      {SETTINGS_TABS.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            id={`settings-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`settings-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`flex min-h-11 shrink-0 items-center gap-2 rounded-control px-3 py-2 text-left transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              selected ? "bg-forest text-paper" : "text-ink hover:bg-mint"
            }`}
          >
            <SettingsTabIcon id={tab.id} />
            <span className="min-w-0">
              <span className="block whitespace-nowrap font-body text-sm font-bold">{tab.label}</span>
              <span className={`hidden text-xs md:block ${selected ? "text-paper/75" : "text-muted"}`}>
                {tab.hint}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}