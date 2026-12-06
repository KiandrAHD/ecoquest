import { describe, expect, it } from "vitest";
import {
  TUTORIAL_STEPS,
  advanceTutorial,
  createTutorialRun,
  currentTutorialStep,
  isAwaitingAction,
  startTutorial,
  tutorialProgress,
  type TutorialSignal,
} from "@/features/onboarding/tutorialFlow";

const stepIds = TUTORIAL_STEPS.map((step) => step.id);

/** Every tutorial run starts after the explicit "Mulai Tutorial" confirmation. */
function started(signals: TutorialSignal[]) {
  return signals.reduce(advanceTutorial, startTutorial(createTutorialRun()));
}

describe("interactive tutorial flow", () => {
  it("starts on the welcome step and never auto-completes", () => {
    const state = createTutorialRun();
    expect(state.currentIndex).toBe(0);
    expect(currentTutorialStep(state).id).toBe("welcome");
    expect(state.completedSteps).toEqual([]);
    expect(isAwaitingAction(state)).toBe(true);
    expect(advanceTutorial(state, "moved").currentIndex).toBe(0);
  });

  it("ignores unrelated signals instead of granting progress", () => {
    const afterStart = startTutorial(createTutorialRun());
    expect(currentTutorialStep(afterStart).id).toBe("movement");
    const afterRandom = advanceTutorial(afterStart, "panel-opened:learning");
    expect(afterRandom.currentIndex).toBe(afterStart.currentIndex);
    const afterMove = advanceTutorial(afterStart, "moved");
    expect(currentTutorialStep(afterMove).id).toBe("interaction");
    // A second "moved" is now irrelevant and must not skip interaction.
    expect(currentTutorialStep(advanceTutorial(afterMove, "moved")).id).toBe("interaction");
  });

  it("walks every step in order and completes once", () => {
    const state = started([
      "moved",
      "interacted:eco-companion",
      "reached-objective",
      "panel-opened:learning",
      "panel-opened:minigame",
    ]);
    expect(state.finished).toBe(true);
    expect(currentTutorialStep(state).id).toBe("complete");
    expect(state.completedSteps).toEqual(stepIds.filter((id) => id !== "complete"));
    expect(advanceTutorial(state, "moved")).toBe(state);
    expect(tutorialProgress(state)).toBe(1);
  });

  it("requires the specific ECO interaction, not any interaction", () => {
    const afterMove = started(["moved"]);
    const wrongNpc = advanceTutorial(afterMove, "interacted:npc-bu-sari");
    expect(currentTutorialStep(wrongNpc).id).toBe("interaction");
    expect(wrongNpc.hint).toContain("ECO");
    const rightNpc = advanceTutorial(wrongNpc, "interacted:eco-companion");
    expect(currentTutorialStep(rightNpc).id).toBe("navigation");
  });

  it("requires the learning panel, not the mini-game panel", () => {
    let state = started(["moved", "interacted:eco-companion", "reached-objective"]);
    expect(currentTutorialStep(state).id).toBe("learning");
    state = advanceTutorial(state, "panel-opened:minigame");
    expect(currentTutorialStep(state).id).toBe("learning");
    state = advanceTutorial(state, "panel-opened:decision");
    expect(currentTutorialStep(state).id).toBe("learning");
    state = advanceTutorial(state, "panel-opened:learning");
    expect(currentTutorialStep(state).id).toBe("minigame");
  });

  it("marks finished only after the last step", () => {
    const beforeLast = started(["moved", "interacted:eco-companion", "reached-objective", "panel-opened:learning"]);
    expect(beforeLast.finished).toBe(false);
    expect(tutorialProgress(beforeLast)).toBeCloseTo(0.8);
    expect(advanceTutorial(beforeLast, "panel-opened:minigame").finished).toBe(true);
  });

  it("exposes a stable id list used by the UI", () => {
    expect(stepIds).toEqual(["welcome", "movement", "interaction", "navigation", "learning", "minigame", "complete"]);
  });
});
