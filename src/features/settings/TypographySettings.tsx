import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import {
  BODY_FONTS,
  DEFAULT_SETTINGS,
  DISPLAY_FONTS,
  FONT_SCALES,
  LETTER_SPACINGS,
  LINE_HEIGHTS,
  fontScaleMultiplier,
  type DisplayFontId,
  type FontFamilyId,
  type FontScaleId,
  type LetterSpacingId,
  type LineHeightId,
} from "@/data/settings";
import { useSettingsStore } from "@/stores/settingsStore";
import { SettingsDivider, SettingsSection } from "@/features/settings/SettingsSection";

const BODY_OPTIONS = BODY_FONTS.map((font) => ({ id: font.id, label: font.label, note: font.note }));
const DISPLAY_OPTIONS = DISPLAY_FONTS.map((font) => ({ id: font.id, label: font.label, note: font.note }));
const SCALE_OPTIONS = FONT_SCALES.map((scale) => ({
  id: scale.id,
  label: scale.label,
  note: `${Math.round(scale.multiplier * 100)}%`,
}));
const LINE_OPTIONS = LINE_HEIGHTS.map((item) => ({ id: item.id, label: item.label, note: `${item.value}×` }));
const SPACING_OPTIONS = LETTER_SPACINGS.map((item) => ({ id: item.id, label: item.label, note: item.value }));

export function TypographySettings() {
  const bodyFont = useSettingsStore((state) => state.bodyFont);
  const displayFont = useSettingsStore((state) => state.displayFont);
  const fontScale = useSettingsStore((state) => state.fontScale);
  const lineHeight = useSettingsStore((state) => state.lineHeight);
  const letterSpacing = useSettingsStore((state) => state.letterSpacing);
  const update = useSettingsStore((state) => state.update);

  const bodyLabel = BODY_FONTS.find((font) => font.id === bodyFont)?.label ?? "Nunito";
  const displayLabel = DISPLAY_FONTS.find((font) => font.id === displayFont)?.label ?? "Baloo 2";
  const percent = Math.round(fontScaleMultiplier(fontScale) * 100);

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Jenis huruf"
        description="Pilih keluarga font untuk isi bacaan dan untuk judul. Semua pilihan sudah dimuat oleh aplikasi dengan fallback sistem."
      >
        <div className="py-2">
          <SegmentedControl<FontFamilyId>
            label="Font isi (body)"
            value={bodyFont}
            options={BODY_OPTIONS}
            onChange={(value) => update({ bodyFont: value })}
            columnsClassName="grid-cols-1 sm:grid-cols-3"
          />
        </div>
        <SettingsDivider />
        <div className="py-2">
          <SegmentedControl<DisplayFontId>
            label="Font judul (display)"
            value={displayFont}
            options={DISPLAY_OPTIONS}
            onChange={(value) => update({ displayFont: value })}
            columnsClassName="grid-cols-1 sm:grid-cols-2"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title="Ukuran dan spasi"
        description="Ukuran teks berlaku langsung ke seluruh antarmuka. Skala antarmuka terpisah dapat diatur di kategori Tampilan."
      >
        <div className="py-2">
          <SegmentedControl<FontScaleId>
            label="Skala teks"
            value={fontScale}
            options={SCALE_OPTIONS}
            onChange={(value) => update({ fontScale: value })}
            columnsClassName="grid-cols-2 sm:grid-cols-4"
          />
        </div>
        <SettingsDivider />
        <div className="py-2">
          <SegmentedControl<LineHeightId>
            label="Tinggi baris"
            value={lineHeight}
            options={LINE_OPTIONS}
            onChange={(value) => update({ lineHeight: value })}
            columnsClassName="grid-cols-3"
          />
        </div>
        <SettingsDivider />
        <div className="py-2">
          <SegmentedControl<LetterSpacingId>
            label="Jarak antarhuruf"
            value={letterSpacing}
            options={SPACING_OPTIONS}
            onChange={(value) => update({ letterSpacing: value })}
            columnsClassName="grid-cols-2"
          />
        </div>
      </SettingsSection>

      <div className="rounded-card border border-border bg-paper p-4 sm:p-5" aria-live="polite">
        <p className="font-body text-xs font-extrabold tracking-[0.14em] text-leaf">PRATINJAU LANGSUNG</p>
        <h4 className="mt-1 font-display text-2xl font-bold leading-tight text-ink">
          Sungai bersih, masa depan cerah
        </h4>
        <p className="mt-2 font-body text-sm leading-relaxed text-ink">
          Air limbah rumah tangga perlu diolah sebelum kembali ke lingkungan. Warga Nusantara Valley belajar
          memilih tindakan yang mengurangi masalah dari sumbernya, bukan hanya membersihkan akibatnya.
        </p>
        <p className="mt-3 font-body text-xs text-muted">
          Isi: {bodyLabel} · Judul: {displayLabel} · Skala teks {percent}% · Tinggi baris {lineHeight} · Jarak huruf{" "}
          {letterSpacing}
        </p>
        <SecondaryButton
          className="mt-3"
          variant="outline"
          size="sm"
          onClick={() =>
            update({
              bodyFont: DEFAULT_SETTINGS.bodyFont,
              displayFont: DEFAULT_SETTINGS.displayFont,
              fontScale: DEFAULT_SETTINGS.fontScale,
              lineHeight: DEFAULT_SETTINGS.lineHeight,
              letterSpacing: DEFAULT_SETTINGS.letterSpacing,
            })
          }
        >
          Kembalikan tipografi default
        </SecondaryButton>
      </div>
    </div>
  );
}