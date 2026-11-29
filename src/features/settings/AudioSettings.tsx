import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { Slider } from "@/components/ui/Slider";
import { Toggle } from "@/components/ui/Toggle";
import { DEFAULT_SETTINGS } from "@/data/settings";
import { audioManager } from "@/services/audio/AudioManager";
import { useSettingsStore } from "@/stores/settingsStore";
import { SettingsDivider, SettingsSection } from "@/features/settings/SettingsSection";

export function AudioSettings() {
  const musicEnabled = useSettingsStore((state) => state.musicEnabled);
  const sfxEnabled = useSettingsStore((state) => state.sfxEnabled);
  const musicVolume = useSettingsStore((state) => state.musicVolume);
  const sfxVolume = useSettingsStore((state) => state.sfxVolume);
  const update = useSettingsStore((state) => state.update);

  const supported = audioManager.isSupported;
  const muted = !musicEnabled && !sfxEnabled;

  return (
    <div className="space-y-6">
      {!supported ? (
        <p className="rounded-control border border-market/30 bg-market-soft p-3 font-body text-sm text-ink">
          Browser ini tidak menyediakan Web Audio API. Pengaturan tetap tersimpan, tetapi suara tidak dapat
          diputar.
        </p>
      ) : null}

      <SettingsSection
        title="Musik latar"
        description="Ambience per layar: menu, peta dunia, dan dunia misi. Trek berganti dengan fade dan tidak pernah menumpuk."
      >
        <Toggle
          label="Aktifkan musik"
          description="Musik dimulai setelah interaksi pertama, sesuai kebijakan autoplay browser."
          checked={musicEnabled}
          onChange={(value) => update({ musicEnabled: value })}
        />
        <SettingsDivider />
        <Slider
          label="Volume musik"
          value={musicVolume}
          onChange={(value) => update({ musicVolume: value })}
          disabled={!musicEnabled}
          description={musicEnabled ? "Berlaku langsung pada trek yang sedang diputar." : "Aktifkan musik untuk mengatur volume."}
          trailing={
            <SecondaryButton
              size="sm"
              variant="outline"
              onClick={() => audioManager.previewMusic("menu")}
              aria-label="Putar pratinjau musik"
            >
              Pratinjau
            </SecondaryButton>
          }
        />
      </SettingsSection>

      <SettingsSection
        title="Efek suara"
        description="Isyarat pendek untuk tombol, penemuan objek, dialog, dan navigasi. Tidak diputar berulang saat render."
      >
        <Toggle
          label="Aktifkan efek suara"
          description="Efek suara menggunakan volume terpisah dari musik."
          checked={sfxEnabled}
          onChange={(value) => update({ sfxEnabled: value })}
        />
        <SettingsDivider />
        <Slider
          label="Volume efek suara"
          value={sfxVolume}
          onChange={(value) => update({ sfxVolume: value })}
          disabled={!sfxEnabled}
          description={sfxEnabled ? "Berlaku langsung pada isyarat berikutnya." : "Aktifkan efek suara untuk mengatur volume."}
          trailing={
            <SecondaryButton
              size="sm"
              variant="outline"
              onClick={() => audioManager.previewSfx("success")}
              aria-label="Putar pratinjau efek suara"
            >
              Pratinjau
            </SecondaryButton>
          }
        />
      </SettingsSection>

      <SettingsSection title="Kontrol cepat" description="Matikan seluruh audio sekaligus tanpa kehilangan nilai volume.">
        <Toggle
          label="Bisukan semua audio"
          description="Mematikan musik dan efek suara. Volume tersimpan untuk dipulihkan nanti."
          checked={muted}
          onChange={(value) => update({ musicEnabled: !value, sfxEnabled: !value })}
        />
        <SettingsDivider />
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <p className="max-w-md font-body text-xs leading-relaxed text-muted">
            Semua audio dibuat secara prosedural dengan Web Audio API (nada orisinal, bukan aset pihak ketiga).
            Belum ada musik final berlisensi; lihat <code className="font-mono">.docs/AUDIO_SYSTEM.md</code>.
          </p>
          <SecondaryButton
            size="sm"
            variant="outline"
            onClick={() =>
              update({
                musicEnabled: DEFAULT_SETTINGS.musicEnabled,
                sfxEnabled: DEFAULT_SETTINGS.sfxEnabled,
                musicVolume: DEFAULT_SETTINGS.musicVolume,
                sfxVolume: DEFAULT_SETTINGS.sfxVolume,
              })
            }
          >
            Reset audio
          </SecondaryButton>
        </div>
      </SettingsSection>
    </div>
  );
}