import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { APP_META } from "@/data/appMeta";
import { useAppStore } from "@/stores/appStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { SettingsDivider, SettingsSection } from "@/features/settings/SettingsSection";

function formatDate(value: string | null): string {
  if (!value) return "Belum ada penyimpanan";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Waktu tidak diketahui";
  return date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

export function AboutSettings() {
  const resetSettings = useSettingsStore((state) => state.reset);
  const discoveries = useAppStore((state) => state.discoveries);
  const lastSavedAt = useAppStore((state) => state.lastSavedAt);
  const resetProgress = useAppStore((state) => state.resetProgress);
  const [confirmingSettings, setConfirmingSettings] = useState(false);
  const [confirmingProgress, setConfirmingProgress] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 rounded-card border border-border bg-cream/60 p-4">
        <img src="/assets/branding/ecoquest-logo.png" alt="Logo ECOQUEST" className="h-14 w-24 object-contain" />
        <div>
          <p className="font-body text-xs font-extrabold tracking-[0.14em] text-leaf">TENTANG APLIKASI</p>
          <h3 className="font-display text-2xl font-bold text-ink">{APP_META.name}</h3>
          <p className="font-body text-sm text-muted">{APP_META.tagline}</p>
        </div>
      </div>

      <SettingsSection title="Informasi produk" description={APP_META.productLine}>
        <dl className="grid gap-2 py-3 font-body text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="font-bold text-muted">Versi</dt>
          <dd className="text-ink">{APP_META.version} (competition MVP)</dd>
          <dt className="font-bold text-muted">Lisensi</dt>
          <dd className="text-ink">
            <a
              href={APP_META.licenseUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="font-semibold text-forest underline decoration-forest/40 underline-offset-4 hover:text-forest-dark"
            >
              {APP_META.license}
            </a>
          </dd>
          <dt className="font-bold text-muted">Repositori</dt>
          <dd className="min-w-0 break-words text-ink">
            <a
              href={APP_META.repository}
              target="_blank"
              rel="noreferrer noopener"
              className="font-semibold text-forest underline decoration-forest/40 underline-offset-4 hover:text-forest-dark"
            >
              github.com/KiandrAHD/ecoquest
            </a>
          </dd>
          <dt className="font-bold text-muted">Bahasa</dt>
          <dd className="text-ink">Bahasa Indonesia</dd>
        </dl>
      </SettingsSection>

      <SettingsSection
        title="Penyimpanan lokal"
        description="Data berada di browser dan perangkat ini; tidak ada sinkronisasi cloud."
      >
        <dl className="grid gap-2 py-3 font-body text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="font-bold text-muted">Preferensi</dt>
          <dd className="text-ink">
            <code className="font-mono text-xs">{APP_META.storageKeys.settings}</code> · tersimpan otomatis
          </dd>
          <dt className="font-bold text-muted">Progres misi</dt>
          <dd className="text-ink">
            <code className="font-mono text-xs">{APP_META.storageKeys.save}</code> · tersimpan otomatis
          </dd>
          <dt className="font-bold text-muted">Jurnal penemuan</dt>
          <dd className="text-ink">
            <code className="font-mono text-xs">{APP_META.storageKeys.progress}</code> · {discoveries.length} penemuan
          </dd>
          <dt className="font-bold text-muted">Terakhir disimpan</dt>
          <dd className="text-ink">{formatDate(lastSavedAt)}</dd>
        </dl>
        <SettingsDivider />
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <p className="max-w-md font-body text-xs text-muted">
            Reset preferensi tidak menghapus jurnal. Hapus jurnal hanya menghapus penemuan eksplorasi, bukan
            pengaturan.
          </p>
          <div className="flex flex-wrap gap-2">
            <SecondaryButton size="sm" variant="outline" onClick={() => setConfirmingSettings(true)}>
              Reset pengaturan
            </SecondaryButton>
            <SecondaryButton size="sm" variant="outline" onClick={() => setConfirmingProgress(true)}>
              Hapus jurnal
            </SecondaryButton>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection title="Atribusi" description="Aset dan pustaka pihak ketiga yang digunakan.">
        <ul className="grid gap-1.5 py-3 font-body text-sm text-ink">
          <li>Phaser 4.2.1 — MIT License (game runtime).</li>
          <li>React 19 — MIT License.</li>
          <li>Nunito, Baloo 2, Poppins, Atkinson Hyperlegible — SIL Open Font License melalui Google Fonts.</li>
          <li>Logo dan maskot ECOQUEST — aset resmi produk ECOQUEST.</li>
          <li>Musik dan efek suara — dibuat prosedural (Web Audio API), bukan aset berhak cipta pihak ketiga.</li>
        </ul>
      </SettingsSection>

      <ConfirmDialog
        open={confirmingSettings}
        title="Reset semua pengaturan?"
        body="Seluruh preferensi akan kembali ke nilai default."
        warning="Jurnal penemuan dan progres misi tetap tersimpan."
        confirmLabel="Ya, reset pengaturan"
        onConfirm={() => {
          resetSettings();
          setConfirmingSettings(false);
        }}
        onCancel={() => setConfirmingSettings(false)}
      />

      <ConfirmDialog
        open={confirmingProgress}
        title="Hapus jurnal penemuan?"
        body="Semua catatan objek yang pernah diperiksa akan dihapus dari perangkat ini."
        warning="Tindakan ini tidak dapat dibatalkan. Preferensi tetap tersimpan."
        confirmLabel="Ya, hapus jurnal"
        tone="danger"
        onConfirm={() => {
          resetProgress();
          setConfirmingProgress(false);
        }}
        onCancel={() => setConfirmingProgress(false)}
      />
    </div>
  );
}