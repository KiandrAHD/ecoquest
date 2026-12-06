import { create } from "zustand";
import {
  ONBOARDING_REVISION,
  clearOnboarding,
  loadOnboarding,
  saveOnboarding,
  type OnboardingSnapshot,
  type OnboardingStatus,
} from "@/services/storage/onboardingStorage";

/**
 * First-time onboarding state.
 *
 * `status` is the persisted truth ("pending" = never finished, "completed",
 * "skipped"). `replaying` is a transient, non-persisted flag set when the player
 * asks to repeat the tutorial from the help menu, so a replay never rewrites the
 * completed status until the player actually finishes/skips again.
 *
 * This store never touches mission progression, coins, or the campaign save.
 */
export interface OnboardingStoreState {
  status: OnboardingStatus;
  completedAt: string | null;
  /** Transient: the player re-opened the tutorial from the help menu. */
  replaying: boolean;
  hydrated: boolean;

  hydrate: () => void;
  /** Finished the tutorial for real (records completion). */
  complete: () => void;
  /** Player chose "Lewati Tutorial". */
  skip: () => void;
  /** Re-open the tutorial from a help entry without changing persisted status. */
  startReplay: () => void;
  /** Leave a replay without recording an outcome. */
  stopReplay: () => void;
  /** Full reset back to a first-run state for this device. */
  reset: () => void;
}

function persist(status: OnboardingStatus, completedAt: string | null): void {
  saveOnboarding({ status, completedAt, revision: ONBOARDING_REVISION });
}

const initial = loadOnboarding();

export const useOnboardingStore = create<OnboardingStoreState>((set) => ({
  status: initial.status,
  completedAt: initial.completedAt,
  replaying: false,
  hydrated: false,

  hydrate: () => {
    const snapshot: OnboardingSnapshot = loadOnboarding();
    set({ status: snapshot.status, completedAt: snapshot.completedAt, hydrated: true });
  },

  complete: () => {
    const completedAt = new Date().toISOString();
    persist("completed", completedAt);
    set({ status: "completed", completedAt, replaying: false });
  },

  skip: () => {
    persist("skipped", null);
    set({ status: "skipped", completedAt: null, replaying: false });
  },

  startReplay: () => set({ replaying: true }),
  stopReplay: () => set({ replaying: false }),

  reset: () => {
    clearOnboarding();
    set({ status: "pending", completedAt: null, replaying: false });
  },
}));

/**
 * True when the guided tutorial should auto-show for a brand-new player. Settings
 * can suppress the automatic appearance; an explicit replay always wins.
 */
export function shouldAutoShowTutorial(
  state: Pick<OnboardingStoreState, "status" | "replaying">,
  autoTutorialEnabled: boolean,
): boolean {
  if (state.replaying) return true;
  if (!autoTutorialEnabled) return false;
  return state.status === "pending";
}
