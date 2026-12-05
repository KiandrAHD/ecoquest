import { useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDialogContainer } from "@/features/game-ui/fullscreenStage";
import { useDialogFocusTrap } from "@/features/game-ui/useDialogFocusTrap";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";

export interface MissionCompleteSummary {
  missionNumber: number;
  missionTitle: string;
  objectivesCompleted: number;
  objectivesTotal: number;
  decisionsApplied: number;
  reward: number;
}

interface MissionCompleteScreenProps {
  open: boolean;
  summary: MissionCompleteSummary;
  nextMissionTitle?: string;
  nextDistrictName?: string;
  onOpenJournal: () => void;
  onContinue: () => void;
}

interface StatProps {
  label: string;
  value: string;
  hint?: string;
}

function Stat({ label, value, hint }: StatProps): ReactNode {
  return (
    <div className="rounded-control border border-border bg-cream/70 px-4 py-3 text-center">
      <p className="font-body text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="font-display text-2xl font-bold text-ink">{value}</p>
      {hint ? <p className="font-body text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/**
 * Mission Complete screen (Feature D).
 *
 * Rendered as an overlay inside the fullscreen stage via {@link useDialogContainer}
 * so completing a mission never exits fullscreen. It is informational only — the
 * domain has already persisted the completion; this screen never mutates progress.
 */
export function MissionCompleteScreen({
  open,
  summary,
  nextMissionTitle,
  nextDistrictName,
  onOpenJournal,
  onContinue,
}: MissionCompleteScreenProps) {
  const container = useDialogContainer();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(open, panelRef);

  if (!open || typeof document === "undefined") return null;

  const surface = (
    <div
      className="absolute inset-0 z-[90] grid place-items-center overflow-y-auto bg-ink/60 p-3 backdrop-blur-[2px] sm:p-6"
      role="presentation"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-lg rounded-card border border-border bg-paper p-6 shadow-2xl sm:p-8"
      >
        <p className="font-body text-xs font-bold uppercase tracking-wide text-leaf">
          Misi 0{summary.missionNumber} selesai
        </p>
        <h2 id={titleId} className="mt-1 font-display text-3xl font-bold text-ink">
          Kerja bagus!
        </h2>
        <p className="mt-2 font-body text-sm text-muted">
          {summary.missionTitle} tuntas. Dampak pilihanmu sudah tercatat di dunia ECOQUEST.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat
            label="Investigasi"
            value={`${summary.objectivesCompleted}/${summary.objectivesTotal}`}
            hint="tujuan selesai"
          />
          <Stat label="Keputusan" value={`${summary.decisionsApplied}`} hint="diterapkan" />
          <Stat label="Eco Coins" value={`+${summary.reward}`} hint="hadiah misi" />
        </div>

        {nextMissionTitle && nextDistrictName ? (
          <p className="mt-5 rounded-control border border-leaf/30 bg-mint p-3 font-body text-sm text-forest">
            Distrik berikutnya: <b>{nextMissionTitle}</b> · {nextDistrictName}. Lanjutkan untuk menerima briefing misi baru.
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <SecondaryButton variant="outline" size="md" onClick={onOpenJournal}>
            Buka Jurnal
          </SecondaryButton>
          <PrimaryButton size="md" onClick={onContinue}>
            Lanjutkan
          </PrimaryButton>
        </div>
      </div>
    </div>
  );

  return createPortal(surface, container ?? document.body);
}
