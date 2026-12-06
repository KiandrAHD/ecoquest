/**
 * Pure state machine for the guided first-time tutorial.
 *
 * The tutorial only advances when the *real* game reports the action it asked
 * for: a movement event from the Phaser scene, an interaction with the ECO
 * hotspot, the navigation route reaching its target, or a learning/mini-game
 * panel opening. A stray keypress, a random button or an unrelated panel never
 * grants progress, and the tutorial never writes mission progress.
 */

export type TutorialStepId =
  | "welcome"
  | "movement"
  | "interaction"
  | "navigation"
  | "learning"
  | "minigame"
  | "complete";

export interface TutorialStep {
  id: TutorialStepId;
  title: string;
  /** Short instruction; the UI never renders more than this per step. */
  instruction: string;
  /** What the player must do; shown as a one-line checklist. */
  task: string;
  /** False only for the welcome and completion steps (no action to validate). */
  requiresAction: boolean;
}

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    id: "welcome",
    title: "Selamat datang di EcoQuest!",
    instruction:
      "Jelajahi dunia, selesaikan tantangan, dan bantu menciptakan lingkungan yang lebih baik.",
    task: "Kenali ECO, teman penjelajahmu.",
    requiresAction: false,
  },
  {
    id: "movement",
    title: "Coba bergerak",
    instruction:
      "Gunakan WASD atau tombol panah. Di layar sentuh, gunakan joystick di kiri bawah atau ketuk tanah.",
    task: "Berjalan sedikit ke arah mana pun.",
    requiresAction: true,
  },
  {
    id: "interaction",
    title: "Dekati ECO dan berinteraksi",
    instruction:
      "Dekati karakter ECO, lalu tekan E di komputer atau tombol Interaksi di layar sentuh.",
    task: "Bicara dengan ECO.",
    requiresAction: true,
  },
  {
    id: "navigation",
    title: "Ikuti penunjuk tujuan",
    instruction:
      "Objective pertamamu: temui Bu Sari di dekat sungai. Ikuti jalur emas dan panah penunjuk arah.",
    task: "Capai lokasi tujuan pertama.",
    requiresAction: true,
  },
  {
    id: "learning",
    title: "Buka informasi edukasi",
    instruction:
      "Papan pengetahuan menyimpan penjelasan singkat tentang masalah lingkungan di distrik ini.",
    task: "Buka satu panel pembelajaran.",
    requiresAction: true,
  },
  {
    id: "minigame",
    title: "Kenali mini-game",
    instruction:
      "Mini-game menguji pemahaman, bukan kecepatan. Kamu boleh mencoba ulang sampai lulus.",
    task: "Buka mini-game untuk melihat instruksinya.",
    requiresAction: true,
  },
  {
    id: "complete",
    title: "Hebat! Kamu sudah memahami dasar permainan EcoQuest.",
    instruction: "Sekarang kamu siap menjelajah NusaTara Valley dan membantu warganya.",
    task: "Mulai Mission 01 atau ulangi tutorial kapan saja.",
    requiresAction: false,
  },
];

export type TutorialSignal =
  | "moved"
  | `interacted:${string}`
  | "reached-objective"
  | `panel-opened:${string}`;

export interface TutorialRun {
  currentIndex: number;
  completedSteps: TutorialStepId[];
  finished: boolean;
  /** Gentle nudge shown after an unrelated action; never blocks the player. */
  hint: string | null;
}

export function createTutorialRun(): TutorialRun {
  return { currentIndex: 0, completedSteps: [], finished: false, hint: null };
}

/** Index of the first step that actually requires a player action. */
const FIRST_ACTION_INDEX = TUTORIAL_STEPS.findIndex((step) => step.requiresAction);

export function currentTutorialStep(run: TutorialRun): TutorialStep {
  return TUTORIAL_STEPS[Math.min(run.currentIndex, TUTORIAL_STEPS.length - 1)];
}

/**
 * True while the player still has something to *do*. The welcome step counts
 * as awaiting (the player must press "Mulai Tutorial"), and so does every
 * action-gated step.
 */
export function isAwaitingAction(run: TutorialRun): boolean {
  return !run.finished;
}

/** The signal that satisfies a step, or null when the step is informational. */
export function expectedSignal(step: TutorialStep): TutorialSignal | null {
  switch (step.id) {
    case "movement":
      return "moved";
    case "interaction":
      return "interacted:eco-companion";
    case "navigation":
      return "reached-objective";
    case "learning":
      return "panel-opened:learning";
    case "minigame":
      return "panel-opened:minigame";
    default:
      return null;
  }
}

const MISMATCH_HINT: Partial<Record<TutorialStepId, string>> = {
  movement: "Tekan WASD, tombol panah, atau geser joystick untuk mulai bergerak.",
  interaction: "Masih jauh dari ECO — ikuti penanda, lalu tekan tombol Interaksi.",
  navigation: "Belum sampai. Ikuti jalur emas menuju penanda tujuan.",
  learning: "Buka panel pembelajaran dari objek bertanda atau panel tujuan.",
  minigame: "Buka mini-game dari panel tujuan atau ikon kuis di HUD.",
};

/**
 * Advances the tutorial only when `signal` matches the current step's
 * requirement. Informational steps (welcome) advance on the UI's own
 * confirmation, which is delivered by {@link startTutorial}.
 */
export function advanceTutorial(run: TutorialRun, signal: TutorialSignal): TutorialRun {
  if (run.finished) return run;
  // The welcome step is only ever passed by the explicit "Mulai Tutorial" action.
  if (run.currentIndex < FIRST_ACTION_INDEX) return run;
  const step = currentTutorialStep(run);
  if (!step.requiresAction) return run;

  const expected = expectedSignal(step);
  if (!expected || expected !== signal) {
    const hint = MISMATCH_HINT[step.id] ?? null;
    return hint && hint !== run.hint ? { ...run, hint } : run;
  }

  const completedSteps = [...run.completedSteps, step.id];
  const currentIndex = run.currentIndex + 1;
  // The step after the last action is the informational completion step; the
  // run is finished only once that final index is reached.
  const finished = currentIndex >= TUTORIAL_STEPS.length - 1;
  return {
    currentIndex: Math.min(currentIndex, TUTORIAL_STEPS.length - 1),
    completedSteps,
    finished,
    hint: null,
  };
}

/** Used by the UI when the player presses the primary button on welcome. */
export function startTutorial(run: TutorialRun): TutorialRun {
  if (run.currentIndex !== 0) return run;
  return { ...run, currentIndex: Math.max(1, FIRST_ACTION_INDEX), completedSteps: ["welcome"] };
}

/** Progress 0..1 for the visual step indicator. */
export function tutorialProgress(run: TutorialRun): number {
  const actionable = TUTORIAL_STEPS.filter((step) => step.requiresAction).length;
  if (actionable === 0) return 1;
  const done = run.completedSteps.filter((id) =>
    TUTORIAL_STEPS.find((step) => step.id === id)?.requiresAction,
  ).length;
  return Math.min(1, done / actionable);
}
