import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { Toggle } from "@/components/ui/Toggle";
import { TOUCH_CONTROL_OPTIONS, type TouchControlMode } from "@/data/settings";
import { useSettingsStore } from "@/stores/settingsStore";
import { useOnboardingStore } from "@/stores/onboardingStore";
import { useAppStore } from "@/stores/appStore";
import { SettingsDivider, SettingsSection } from "@/features/settings/SettingsSection";

const TOUCH_OPTIONS = TOUCH_CONTROL_OPTIONS.map((option) => ({
  id: option.id,
  label: option.label,
  note: option.note,
}));

export function GameplaySettings() {
  const showTutorialHints = useSettingsStore((state) => state.showTutorialHints);
  const showInteractionPrompts = useSettingsStore((state) => state.showInteractionPrompts);
  const cameraFollow = useSettingsStore((state) => state.cameraFollow);
  const touchControls = useSettingsStore((state) => state.touchControls);
  const keyboardHints = useSettingsStore((state) => state.keyboardHints);
  const autoTutorial = useSettingsStore((state) => state.autoTutorial);
  const tapToMove = useSettingsStore((state) => state.tapToMove);
  const update = useSettingsStore((state) => state.update);
  const startReplay = useOnboardingStore((state) => state.startReplay);
  const closeSettings = useAppStore((state) => state.closeSettings);
  const selectMission = useAppStore((state) => state.selectMission);
  const navigate = useAppStore((state) => state.navigate);

  const replayTutorial = (): void => {
    closeSettings();
    startReplay();
    selectMission("save-our-river");
    navigate("game-prototype");
  };

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Petunjuk di dunia"
        description="Membantu orientasi tanpa menutupi area permainan. Semua pilihan berlaku langsung pada gameplay."
      >
        <Toggle
          label="Tampilkan petunjuk tutorial"
          description="Menampilkan baris kontrol dan saran eksplorasi di sekitar dunia misi."
          checked={showTutorialHints}
          onChange={(value) => update({ showTutorialHints: value })}
        />
        <SettingsDivider />
        <Toggle
          label="Tampilkan prompt interaksi"
          description="Menampilkan chip “E ·” di atas objek terdekat di dalam dunia Phaser."
          checked={showInteractionPrompts}
          onChange={(value) => update({ showInteractionPrompts: value })}
        />
        <SettingsDivider />
        <Toggle
          label="Kamera mengikuti pemain"
          description="Saat dimatikan, kamera tetap di posisi terakhir sehingga kamu bisa mengamati pemandangan."
          checked={cameraFollow}
          onChange={(value) => update({ cameraFollow: value })}
        />
        <SettingsDivider />
        <Toggle
          label="Tutorial otomatis pemain baru"
          description="Menampilkan tutorial interaktif saat pertama kali masuk Mission 01. Kamu selalu bisa melewatinya atau mengulanginya dari sini."
          checked={autoTutorial}
          onChange={(value) => update({ autoTutorial: value })}
        />
        <SettingsDivider />
        <div className="py-3">
          <SecondaryButton variant="outline" onClick={replayTutorial}>Ulangi tutorial interaktif</SecondaryButton>
          <p className="mt-2 font-body text-xs text-muted">Tutorial tidak mengubah progres misi, Eco Coins, atau keputusan kota.</p>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Kontrol perangkat"
        description="Pilih kapan kontrol sentuh ditampilkan."
      >
        <div className="py-2">
          <SegmentedControl<TouchControlMode>
            label="Kontrol sentuh"
            value={touchControls}
            options={TOUCH_OPTIONS}
            onChange={(value) => update({ touchControls: value })}
            columnsClassName="grid-cols-1 sm:grid-cols-3"
          />
        </div>
        <SettingsDivider />
        <Toggle
          label="Ketuk tanah untuk berjalan"
          description="Tap-to-move di area aman pada layar sentuh dan mouse. Joystick/manual selalu dapat membatalkannya."
          checked={tapToMove}
          onChange={(value) => update({ tapToMove: value })}
        />
      </SettingsSection>

      <SettingsSection title="Panduan kontrol" description="Ringkasan tombol yang saat ini aktif.">
        <div className="grid gap-2 py-3 font-body text-sm text-ink sm:grid-cols-2">
          <p><kbd>WASD</kbd> / <kbd>↑ ↓ ← →</kbd> bergerak</p>
          <p><kbd>E</kbd> berinteraksi</p>
          <p>Klik hotspot untuk mendekati objek</p>
          <p><kbd>Esc</kbd> membuka menu jeda</p>
          <p><kbd>Tab</kbd> berpindah fokus di dialog</p>
          <p><kbd>Enter</kbd> mengaktifkan kontrol terpilih</p>
        </div>
        {!keyboardHints ? (
          <p className="pb-3 font-body text-xs text-muted">
            Panduan keyboard disembunyikan di gameplay. Aktifkan kembali di kategori Aksesibilitas.
          </p>
        ) : null}
      </SettingsSection>
    </div>
  );
}