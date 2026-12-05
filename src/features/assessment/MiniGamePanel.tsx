import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { EcoMascot } from "@/components/ui/EcoMascot";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { useDialogContainer } from "@/features/game-ui/fullscreenStage";
import { useDialogFocusTrap } from "@/features/game-ui/useDialogFocusTrap";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { getMiniGameDefinition } from "@/data/miniGameDefinitions";
import { EMPTY_MINI_GAME } from "@/domain/types";
import type { MiniGameResult } from "@/engine/miniGame";
import type { MissionId } from "@/types";

/**
 * Mini-game assessment surface. Declarative questions come from
 * `miniGameDefinitions`; scoring and persistence live in the domain store, so a
 * reload keeps attempts, best score, and pass state. Fullscreen-safe: it portals
 * into the stage and pauses the world instead of exiting fullscreen.
 */
export function MiniGamePanel() {
  const panel = useAppStore((s) => s.activePanel);
  const closePanel = useAppStore((s) => s.closePanel);
  const setPaused = useAppStore((s) => s.setPaused);
  const selectedMissionId = useAppStore((s) => s.selectedMissionId);
  const submitMiniGame = useGameStore((s) => s.submitMiniGame);

  const missionId: MissionId = selectedMissionId ?? "save-our-river";
  const progress = useGameStore((s) => s.miniGames[missionId]) ?? EMPTY_MINI_GAME;
  const definition = getMiniGameDefinition(missionId);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<MiniGameResult | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const wasPausedRef = useRef(false);
  const container = useDialogContainer();

  useDialogFocusTrap(panel === "minigame", panelRef);

  const attempt = useCallback(() => {
    setAnswers({});
    setResult(null);
  }, []);

  const close = useCallback(() => {
    attempt();
    closePanel();
  }, [attempt, closePanel]);

  // Fresh attempt whenever the panel opens for a (possibly different) mission.
  useEffect(() => {
    if (panel !== "minigame") return;
    // Panel reopened: reset answer draft, while persistent result stays in store.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnswers({});
    setResult(null);
  }, [panel, missionId]);

  // Pause the world + lock page scroll while the surface is open.
  useEffect(() => {
    if (panel !== "minigame") return;
    wasPausedRef.current = useAppStore.getState().isPaused;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    gameBridge.emit(GAME_EVENTS.PAUSE_GAME, { reason: "minigame-panel-open" });
    setPaused(true);
    return () => {
      document.body.style.overflow = previousOverflow;
      if (!wasPausedRef.current) {
        gameBridge.emit(GAME_EVENTS.RESUME_GAME, { reason: "minigame-panel-close" });
        setPaused(false);
      }
    };
  }, [panel, setPaused]);

  useEffect(() => {
    if (panel !== "minigame") return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, close]);

  if (panel !== "minigame" || !definition) return null;

  const allAnswered = definition.questions.every((question) => Boolean(answers[question.id]));
  const surface = (
    <div
      className="absolute inset-0 z-50 grid place-items-center bg-ink/50 p-3 sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="minigame-title"
        className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-card border border-border bg-paper p-5 shadow-2xl sm:p-8"
      >
        <div className="flex items-start gap-4">
          <EcoMascot size={64} mood="hint" />
          <div className="min-w-0 flex-1">
            <p className="font-body text-sm font-bold tracking-wide text-leaf">MINI-GAME PEMBELAJARAN</p>
            <h2 id="minigame-title" className="font-display text-2xl font-bold text-ink sm:text-3xl">
              {definition.title}
            </h2>
            <p className="mt-1 font-body text-sm text-muted">{definition.instructions}</p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Tutup mini-game"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-control border border-border text-xl text-muted hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest"
          >
            ×
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 font-body text-xs">
          <span className="rounded-badge bg-cream px-2 py-1 font-bold text-forest">Percobaan: {progress.attempts}</span>
          <span className="rounded-badge bg-cream px-2 py-1 font-bold text-forest">Skor terbaik: {progress.bestScore}</span>
          <span
            className={`rounded-badge px-2 py-1 font-bold ${progress.passed ? "bg-mint text-forest" : "bg-yellow-soft text-market"}`}
          >
            {progress.passed ? "Lulus" : "Belum lulus"}
          </span>
          <span className="rounded-badge bg-cream px-2 py-1 font-bold text-muted">Ambang: {definition.passThreshold}</span>
        </div>

        {result ? (
          <ResultView
            result={result}
            onRetry={attempt}
            onClose={close}
            passedNow={progress.passed || result.passed}
          />
        ) : (
          <>
            <ol className="mt-5 space-y-4">
              {definition.questions.map((question, index) => (
                <li key={question.id}>
                  <fieldset className="rounded-control border border-border bg-cream/40 p-3">
                    <legend className="px-1 font-body text-sm font-bold text-ink">
                      {index + 1}. {question.prompt}
                    </legend>
                    <div role="radiogroup" aria-label={question.prompt} className="mt-2 grid gap-1.5">
                      {question.options.map((option) => {
                        const checked = answers[question.id] === option.id;
                        return (
                          <label
                            key={option.id}
                            className={`flex cursor-pointer items-center gap-2 rounded-control border px-3 py-2 font-body text-sm transition-colors ${
                              checked ? "border-forest bg-mint text-forest" : "border-border bg-paper text-ink hover:bg-mint/60"
                            }`}
                          >
                            <input
                              type="radio"
                              name={question.id}
                              value={option.id}
                              checked={checked}
                              onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.id }))}
                              className="accent-forest"
                            />
                            {option.label}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </li>
              ))}
            </ol>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="font-body text-xs text-muted" aria-live="polite">
                {allAnswered ? "Semua pertanyaan terjawab. Periksa jawabanmu." : "Jawab semua pertanyaan untuk menilai."}
              </p>
              <div className="flex gap-2">
                <SecondaryButton variant="outline" onClick={close}>
                  Tutup
                </SecondaryButton>
                <PrimaryButton
                  disabled={!allAnswered}
                  onClick={() => {
                    const outcome = submitMiniGame(missionId, answers);
                    if (outcome) setResult(outcome);
                  }}
                >
                  Periksa Jawaban
                </PrimaryButton>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );

  if (container) return createPortal(surface, container);
  return surface;
}

function ResultView({
  result,
  passedNow,
  onRetry,
  onClose,
}: {
  result: MiniGameResult;
  passedNow: boolean;
  onRetry: () => void;
  onClose: () => void;
}) {
  return (
    <div className="mt-5">
      <div
        className={`rounded-card border p-4 ${passedNow ? "border-leaf/40 bg-mint" : "border-yellow/70 bg-yellow-soft"}`}
        role="status"
      >
        <p className="font-display text-xl font-bold text-ink">
          Skor {result.score} · {result.correct}/{result.total} benar
        </p>
        <p className="mt-1 font-body text-sm text-ink">
          {passedNow
            ? "Lulus. Mini-game tercatat sebagai syarat misi."
            : "Belum lulus. Baca penjelasan lalu coba lagi."}
        </p>
      </div>

      <ul className="mt-4 space-y-2">
        {result.perQuestion.map((entry, index) => (
          <li
            key={entry.questionId}
            className={`rounded-control border p-3 font-body text-sm ${
              entry.correct ? "border-leaf/30 bg-paper" : "border-market/40 bg-paper"
            }`}
          >
            <p className="font-bold text-ink">
              {entry.correct ? "✓" : "×"} Pertanyaan {index + 1}
            </p>
            <p className="mt-1 text-muted">{entry.explanation}</p>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <SecondaryButton variant="outline" onClick={onRetry}>
          Coba Lagi
        </SecondaryButton>
        <PrimaryButton onClick={onClose}>Selesai</PrimaryButton>
      </div>
    </div>
  );
}