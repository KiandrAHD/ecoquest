import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Toggle } from "@/components/ui/Toggle";
import { LANGUAGES, type LanguageId } from "@/data/settings";
import { SETTINGS_STORAGE_KEY } from "@/services/storage/settingsStorage";
import { useAppStore } from "@/stores/appStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { SettingsDivider, SettingsSection } from "@/features/settings/SettingsSection";

const LANGUAGE_OPTIONS = LANGUAGES.map((language) => ({
  id: language.id,
  label: language.label,
  note: language.available ? "Tersedia" : "Belum diterjemahkan",
  disabled: !language.available,
  disabledReason: language.available ? undefined : "Terjemahan belum tersedia pada versi ini.",
}));

export function GeneralSettings() {
  const language = useSettingsStore((state) => state.language);
  const confirmBeforeExit = useSettingsStore((state) => state.confirmBeforeExit);
  const update = useSettingsStore((state) => state.update);
  const reset = useSettingsStore((state) => state.reset);
  const eraseAllLocalData = useAppStore((state) => state.eraseAllLocalData);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [confirmingErase, setConfirmingErase] = useState(false);

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Bahasa"
        description="Bahasa antarmuka. Hanya bahasa yang benar-benar tersedia dapat dipilih."
      >
        <div className="py-2">
          <SegmentedControl<LanguageId>
            label="Bahasa aplikasi"
            value={language}
            options={LANGUAGE_OPTIONS}
            onChange={(value) => update({ language: value })}
            columnsClassName="grid-cols-1 sm:grid-cols-2"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title="Konfirmasi"
        description="Lindungi progres eksplorasi dari keluar yang tidak disengaja."
      >
        <Toggle
          label="Konfirmasi sebelum keluar dari misi aktif"
          description="Menampilkan dialog konfirmasi saat keluar atau memulai ulang misi."
          checked={confirmBeforeExit}
          onChange={(value) => update({ confirmBeforeExit: value })}
        />
        <SettingsDivider />
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-body text-sm font-bold text-ink">Kembalikan pengaturan awal</p>
            <p className="mt-0.5 font-body text-xs text-muted">
              Hanya preferensi yang dihapus. Progres misi dan jurnal tidak disentuh.
            </p>
          </div>
          <SecondaryButton variant="outline" size="sm" onClick={() => setConfirmingReset(true)}>
            Reset pengaturan
          </SecondaryButton>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Zona berbahaya"
        description="Mulai ulang permainan dari titik nol. Semua data lokal di perangkat ini akan dihapus."
      >
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-body text-sm font-bold text-ink">Hapus semua data lokal</p>
            <p className="mt-0.5 font-body text-xs text-muted">
              Menghapus progres misi, keputusan, skor, jurnal penemuan, dan pengaturan. Permainan dimulai
              kembali dari awal; tindakan ini tidak dapat dibatalkan.
            </p>
          </div>
          <SecondaryButton variant="danger" size="sm" onClick={() => setConfirmingErase(true)}>
            Hapus semua data
          </SecondaryButton>
        </div>
      </SettingsSection>

      <p className="font-body text-xs leading-relaxed text-muted">
        Preferensi disimpan otomatis di perangkat ini melalui kunci{" "}
        <code className="rounded bg-cream px-1 py-0.5 font-mono text-[0.8em] text-ink">{SETTINGS_STORAGE_KEY}</code>.
        Data tidak disinkronkan ke cloud.
      </p>

      <ConfirmDialog
        open={confirmingReset}
        title="Reset semua pengaturan?"
        body="Bahasa, tampilan, tipografi, audio, aksesibilitas, dan gameplay akan kembali ke nilai default."
        warning="Progres misi, penemuan, dan jurnal tetap tersimpan."
        confirmLabel="Ya, reset pengaturan"
        onConfirm={() => {
          reset();
          setConfirmingReset(false);
        }}
        onCancel={() => setConfirmingReset(false)}
      />

      <ConfirmDialog
        open={confirmingErase}
        title="Hapus semua data lokal?"
        body="Progres misi, keputusan kota, skor mini-game, jurnal penemuan, dan pengaturan akan dihapus dari perangkat ini. Permainan akan dimulai kembali dari awal."
        warning="Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, hapus semua data"
        tone="danger"
        onConfirm={() => {
          setConfirmingErase(false);
          eraseAllLocalData();
        }}
        onCancel={() => setConfirmingErase(false)}
      />
    </div>
  );
}