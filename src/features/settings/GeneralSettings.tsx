import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Toggle } from "@/components/ui/Toggle";
import { LANGUAGES, type LanguageId } from "@/data/settings";
import { translate } from "@/i18n";
import { SETTINGS_STORAGE_KEY } from "@/services/storage/settingsStorage";
import { useAppStore } from "@/stores/appStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { SettingsDivider, SettingsSection } from "@/features/settings/SettingsSection";

export function GeneralSettings() {
  const language = useSettingsStore((state) => state.language);
  const confirmBeforeExit = useSettingsStore((state) => state.confirmBeforeExit);
  const update = useSettingsStore((state) => state.update);
  const reset = useSettingsStore((state) => state.reset);
  const eraseAllLocalData = useAppStore((state) => state.eraseAllLocalData);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [confirmingErase, setConfirmingErase] = useState(false);

  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  const languageOptions = LANGUAGES.map((item) => ({
    id: item.id,
    label: item.label,
    note: item.available ? t("available") : "",
    disabled: !item.available,
  }));

  return (
    <div className="space-y-6">
      <SettingsSection title={t("language")} description={t("languageDescription")}>
        <div className="py-2">
          <SegmentedControl<LanguageId>
            label={t("appLanguage")}
            value={language}
            options={languageOptions}
            onChange={(value) => update({ language: value })}
            columnsClassName="grid-cols-1 sm:grid-cols-2"
          />
        </div>
      </SettingsSection>

      <SettingsSection title={t("confirmation")} description={t("confirmationDescription")}>
        <Toggle
          label={t("confirmExit")}
          description={t("confirmExitDescription")}
          checked={confirmBeforeExit}
          onChange={(value) => update({ confirmBeforeExit: value })}
        />
        <SettingsDivider />
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-body text-sm font-bold text-ink">{t("resetSettings")}</p>
            <p className="mt-0.5 font-body text-xs text-muted">{t("resetSettingsWarning")}</p>
          </div>
          <SecondaryButton variant="outline" size="sm" onClick={() => setConfirmingReset(true)}>
            {t("resetSettings")}
          </SecondaryButton>
        </div>
      </SettingsSection>

      <SettingsSection title={t("dangerousZone")} description={t("dangerousDescription")}>
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-body text-sm font-bold text-ink">{t("eraseAll")}</p>
            <p className="mt-0.5 font-body text-xs text-muted">{t("eraseAllDescription")}</p>
          </div>
          <SecondaryButton variant="danger" size="sm" onClick={() => setConfirmingErase(true)}>
            {t("eraseAll")}
          </SecondaryButton>
        </div>
      </SettingsSection>

      <p className="font-body text-xs leading-relaxed text-muted">
        {t("saved")}{" "}
        <code className="rounded bg-cream px-1 py-0.5 font-mono text-[0.8em] text-ink">{SETTINGS_STORAGE_KEY}</code>
      </p>

      <ConfirmDialog
        open={confirmingReset}
        title={t("resetSettingsTitle")}
        body={t("resetSettingsBody")}
        warning={t("resetSettingsWarning")}
        confirmLabel={t("resetSettingsConfirm")}
        onConfirm={() => {
          reset();
          setConfirmingReset(false);
        }}
        onCancel={() => setConfirmingReset(false)}
      />

      <ConfirmDialog
        open={confirmingErase}
        title={t("eraseAllTitle")}
        body={t("eraseAllBody")}
        warning={t("eraseAllWarning")}
        confirmLabel={t("eraseAllConfirm")}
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
