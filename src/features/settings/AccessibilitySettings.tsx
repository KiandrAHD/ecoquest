import { Toggle } from "@/components/ui/Toggle";
import { systemPrefersReducedMotion } from "@/services/settings/applySettings";
import { useSettingsStore } from "@/stores/settingsStore";
import { SettingsDivider, SettingsSection } from "@/features/settings/SettingsSection";
import type { SettingsTabId } from "@/features/settings/SettingsNavigation";

interface AccessibilitySettingsProps {
  onNavigate: (tab: SettingsTabId) => void;
}

export function AccessibilitySettings({ onNavigate }: AccessibilitySettingsProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const highContrast = useSettingsStore((state) => state.highContrast);
  const largerControls = useSettingsStore((state) => state.largerControls);
  const keyboardHints = useSettingsStore((state) => state.keyboardHints);
  const update = useSettingsStore((state) => state.update);
  const systemReduce = systemPrefersReducedMotion();

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Gerakan"
        description="Animasi dekoratif dapat dimatikan tanpa menghilangkan informasi penting."
      >
        <Toggle
          label="Kurangi gerakan (reduced motion)"
          description={
            systemReduce
              ? "Perangkatmu meminta gerakan minimal; opsi ini sudah aktif secara otomatis."
              : "Mematikan animasi latar, sparkle, dan transisi non-esensial di UI maupun Phaser."
          }
          checked={reducedMotion}
          onChange={(value) => update({ reducedMotion: value })}
        />
      </SettingsSection>

      <SettingsSection
        title="Kontras dan keterbacaan"
        description="Status selalu disertai teks atau ikon; warna bukan satu-satunya penanda."
      >
        <Toggle
          label="Kontras tinggi"
          description="Memperkuat warna teks, border, dan permukaan agar lebih mudah dibaca."
          checked={highContrast}
          onChange={(value) => update({ highContrast: value })}
        />
        <SettingsDivider />
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-body text-sm font-bold text-ink">Ukuran teks dan font</p>
            <p className="mt-0.5 font-body text-xs text-muted">
              Atur keluarga font, skala teks, tinggi baris, dan jarak huruf.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("typography")}
            className="min-h-11 rounded-control px-3 font-body text-sm font-bold text-forest underline decoration-forest/40 underline-offset-4 hover:bg-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            Buka Tipografi
          </button>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Kontrol dan bantuan"
        description="Memperbesar target sentuh dan menampilkan panduan tombol."
      >
        <Toggle
          label="Target kontrol lebih besar"
          description="Menaikkan tinggi minimum tombol dan switch agar lebih mudah ditekan."
          checked={largerControls}
          onChange={(value) => update({ largerControls: value })}
        />
        <SettingsDivider />
        <Toggle
          label="Tampilkan panduan keyboard"
          description="Menampilkan petunjuk WASD, E, dan Esc pada layar gameplay."
          checked={keyboardHints}
          onChange={(value) => update({ keyboardHints: value })}
        />
      </SettingsSection>
    </div>
  );
}