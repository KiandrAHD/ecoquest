import { useCallback, useEffect, useRef, useState } from "react";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { GAME_EVENTS } from "@/game/bridge/events";
import { gameBridge } from "@/game/bridge/eventBridge";
import { useAppStore } from "@/stores/appStore";
import { useOnboardingStore } from "@/stores/onboardingStore";
import {
  advanceTutorial,
  createTutorialRun,
  currentTutorialStep,
  startTutorial,
  tutorialProgress,
  type TutorialRun,
  type TutorialSignal,
} from "@/features/onboarding/tutorialFlow";

interface InteractiveTutorialProps {
  enabled: boolean;
}

/**
 * Guided tutorial overlay. It observes real game events and never mutates mission
 * progression. Controls stay usable while it is open; only its small card accepts
 * pointer input, leaving canvas/HUD available for each requested action.
 */
export function InteractiveTutorial({ enabled }: InteractiveTutorialProps) {
  const complete = useOnboardingStore((state) => state.complete);
  const skip = useOnboardingStore((state) => state.skip);
  const stopReplay = useOnboardingStore((state) => state.stopReplay);
  const activePanel = useAppStore((state) => state.activePanel);
  const [run, setRun] = useState<TutorialRun>(createTutorialRun);
  const runRef = useRef(run);

  const update = useCallback((signal: TutorialSignal): void => {
    const next = advanceTutorial(runRef.current, signal);
    if (next === runRef.current) return;
    runRef.current = next;
    setRun(next);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const offMoved = gameBridge.on(GAME_EVENTS.PLAYER_MOVED, () => update("moved"));
    const offInteracted = gameBridge.on(GAME_EVENTS.PLAYER_INTERACTED, (payload) => {
      const step = currentTutorialStep(runRef.current);
      if (step.id === "interaction") update(`interacted:${payload.objectId}`);
      // Navigation means reaching a real mission target after meeting ECO.
      if (step.id === "navigation" && payload.objectId !== "eco-companion") update("reached-objective");
    });
    return () => {
      offMoved();
      offInteracted();
    };
  }, [enabled, update]);

  useEffect(() => {
    if (!enabled || !activePanel) return;
    if (activePanel === "learning") update("panel-opened:learning");
    if (activePanel === "minigame") update("panel-opened:minigame");
  }, [activePanel, enabled, update]);

  if (!enabled) return null;
  const step = currentTutorialStep(run);
  const finish = (): void => {
    complete();
    stopReplay();
  };
  const leave = (): void => {
    skip();
    stopReplay();
  };
  const begin = (): void => {
    const next = startTutorial(runRef.current);
    runRef.current = next;
    setRun(next);
  };

  return (
    <section className="pointer-events-none absolute inset-x-0 top-0 z-40 flex justify-center px-[max(0.75rem,env(safe-area-inset-left))] pt-[max(0.75rem,env(safe-area-inset-top))]" aria-live="polite">
      <div className="pointer-events-auto w-full max-w-lg rounded-card border-2 border-yellow/70 bg-paper/95 p-4 shadow-xl backdrop-blur-sm sm:p-5" role="status" aria-label={`Tutorial langkah ${Math.min(run.currentIndex + 1, 7)} dari 7`}>
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest font-display text-lg font-bold text-paper">ECO</span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2"><p className="font-body text-xs font-extrabold tracking-[0.12em] text-leaf">TUTORIAL · {Math.min(run.currentIndex + 1, 7)}/7</p><button type="button" onClick={leave} className="min-h-11 rounded-control px-2 font-body text-xs font-bold text-muted hover:bg-cream focus-visible:outline-3 focus-visible:outline-forest">Lewati</button></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-leaf transition-[width] duration-300" style={{ width: `${Math.max(8, tutorialProgress(run) * 100)}%` }} /></div>
            <h2 className="mt-3 font-display text-xl font-bold leading-tight text-ink">{step.title}</h2>
            <p className="mt-1 font-body text-sm leading-relaxed text-ink">{step.instruction}</p>
            <p className="mt-2 rounded-control bg-mint px-3 py-2 font-body text-sm font-bold text-forest">{run.finished ? "✓ " : "○ "}{step.task}</p>
            {run.hint ? <p className="mt-2 font-body text-xs font-semibold text-market">Tip: {run.hint}</p> : null}
            {step.id === "welcome" ? <PrimaryButton className="mt-3" size="sm" onClick={begin}>Mulai Tutorial <span aria-hidden="true">→</span></PrimaryButton> : null}
            {run.finished ? <PrimaryButton className="mt-3" size="sm" onClick={finish}>Mulai Mission 01 <span aria-hidden="true">→</span></PrimaryButton> : null}
            {step.id !== "welcome" && !run.finished ? <p className="mt-3 font-body text-xs text-muted">Selesaikan tugas di atas untuk lanjut. Kontrol game tetap aktif.</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
