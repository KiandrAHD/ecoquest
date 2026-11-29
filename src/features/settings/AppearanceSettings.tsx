import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Toggle } from "@/components/ui/Toggle";
import { INTERFACE_SCALES, type InterfaceScaleId } from "@/data/settings";
import { useSettingsStore } from "@/stores/settingsStore";
import { SettingsDivider, SettingsSection } from "@/features/settings/SettingsSection";
import type { SettingsTabId } from "@/features/settings/SettingsNavigation";

interface AppearanceSettingsProps {
  onNavigate: (tab: SettingsTabId) => void;
}

const SCALE_OPTIONS = INTERFACE_SCALES.map((scale) => ({
  id: scale.id,
  label: scale.label,
  note: scale.id === "large" ? "+15% ukuran antarmuka" : "Ukuran standar",
}));

export function AppearanceSettings({ onNavigate }: AppearanceSettingsProps) {
  const interfaceScale = useSettingsStore((state) => state.interfaceScale);
  const reduceEffects = useSettingsStore((state) => state.reduceEffects);
  const update = useSettingsStore((state) => state.update);

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Skala antarmuka"
        description="Perbesar seluruh antarmuka (teks, tombol, jarak) tanpa mengubah pengaturan font. Berguna pada layar kecil atau jarak pandang jauh."
      >
        <div className="py-2">
          <SegmentedControl<InterfaceScaleId>
            label="Ukuran antarmuka"
            value={interfaceScale}
            options={SCALE_OPTIONS}
            onChange={(value) => update({ interfaceScale: value })}
            columnsClassName="grid-cols-2"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title="Efek visual"
        description="Kurangi lapisan transparan dan blur agar teks lebih tajam dan render lebih ringan di perangkat lemah."
      >
        <Toggle
          label="Kurangi transparansi dan blur"
          description="Menonaktifkan backdrop blur serta animasi dekoratif non-esensial."
          checked={reduceEffects}
          onChange={(value) => update({ reduceEffects: value })}
        />
        <SettingsDivider />
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <p className="max-w-md font-body text-sm text-muted">
            Butuh kontras lebih tinggi atau gerakan minimal? Atur di kategori Aksesibilitas.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("accessibility")}
            className="min-h-11 rounded-control px-3 font-body text-sm font-bold text-forest underline decoration-forest/40 underline-offset-4 hover:bg-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            Buka Aksesibilitas
          </button>
        </div>
      </SettingsSection>
    </div>
  );
}