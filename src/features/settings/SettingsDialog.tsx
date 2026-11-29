import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { AppearanceSettings } from "@/features/settings/AppearanceSettings";
import { AccessibilitySettings } from "@/features/settings/AccessibilitySettings";
import { AboutSettings } from "@/features/settings/AboutSettings";
import { AudioSettings } from "@/features/settings/AudioSettings";
import { GameplaySettings } from "@/features/settings/GameplaySettings";
import { GeneralSettings } from "@/features/settings/GeneralSettings";
import { SettingsNavigation, type SettingsTabId } from "@/features/settings/SettingsNavigation";
import { TypographySettings } from "@/features/settings/TypographySettings";
import { hasSettingsStorage } from "@/services/storage/settingsStorage";
import { useAppStore } from "@/stores/appStore";

/**
 * Single settings dialog for the whole application.
 *
 * Rendered once at the app root so the header, main menu, world map and the
 * gameplay pause menu all open the exact same instance instead of mounting
 * competing modals. Opening it never changes the active screen.
 */
export function SettingsDialog() {
  const open = useAppStore((state) => state.settingsOpen);
  const closeSettings = useAppStore((state) => state.closeSettings);
  const [tab, setTab] = useState<SettingsTabId>("general");
  const storageAvailable = hasSettingsStorage();

  const panel = ((): React.ReactNode => {
    switch (tab) {
      case "general":
        return <GeneralSettings />;
      case "appearance":
        return <AppearanceSettings onNavigate={setTab} />;
      case "typography":
        return <TypographySettings />;
      case "audio":
        return <AudioSettings />;
      case "accessibility":
        return <AccessibilitySettings onNavigate={setTab} />;
      case "gameplay":
        return <GameplaySettings />;
      case "about":
        return <AboutSettings />;
      default:
        return null;
    }
  })();

  return (
    <Modal
      open={open}
      onClose={closeSettings}
      title="Pengaturan"
      description="Sesuaikan kenyamanan, tampilan, dan audio. Perubahan langsung berlaku."
      size="lg"
      footer={
        <>
          <p className="mr-auto font-body text-xs text-muted" aria-live="polite">
            {storageAvailable
              ? "Tersimpan otomatis di perangkat ini."
              : "Penyimpanan browser tidak tersedia; preferensi hanya berlaku pada sesi ini."}
          </p>
          <SecondaryButton variant="outline" onClick={closeSettings}>
            Tutup
          </SecondaryButton>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-6">
        <SettingsNavigation active={tab} onChange={setTab} />
        <div
          id={`settings-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`settings-tab-${tab}`}
          tabIndex={0}
          className="min-w-0 rounded-panel focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          {panel}
        </div>
      </div>
    </Modal>
  );
}