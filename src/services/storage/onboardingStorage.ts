/**
 * Persistence for the first-time onboarding (interactive tutorial) state.
 *
 * Stored under its own versioned key (`ecoquest.onboarding.v1`) so it is fully
 * independent from the game save (`ecoquest.save.v1`), the settings
 * (`ecoquest.settings.v1`) and the journal (`ecoquest.progress.v1`). A missing or
 * corrupt payload degrades to "pending" (a brand-new player), which is exactly
 * the desired default. Deletion never touches mission progress, so resetting the
 * tutorial can never reset the campaign.
 *
 * Backward compatibility: because this is a new, additive key, every existing
 * save (v6 and earlier) simply has no onboarding payload and is treated as a
 * first run — no migration of the existing keys is required.
 */

export const ONBOARDING_STORAGE_KEY = "ecoquest.onboarding.v1";
export const ONBOARDING_SCHEMA_VERSION = 1;

export type OnboardingStatus = "pending" | "completed" | "skipped";

export interface OnboardingSnapshot {
  status: OnboardingStatus;
  completedAt: string | null;
  /** Tutorial engine revision the player finished, so a future tutorial can re-show. */
  revision: number;
}

/** Bump to force every returning player through an updated tutorial once. */
export const ONBOARDING_REVISION = 1;

const DEFAULT_SNAPSHOT: OnboardingSnapshot = {
  status: "pending",
  completedAt: null,
  revision: ONBOARDING_REVISION,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickStatus(value: unknown): OnboardingStatus {
  return value === "completed" || value === "skipped" || value === "pending" ? value : "pending";
}

function safeStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function normalizeOnboarding(raw: unknown): OnboardingSnapshot {
  const source = isRecord(raw) && isRecord(raw.state) ? raw.state : isRecord(raw) ? raw : {};
  const revision = typeof source.revision === "number" && Number.isFinite(source.revision)
    ? source.revision
    : 0;
  return {
    // A snapshot from an older tutorial revision is treated as pending again.
    status: revision >= ONBOARDING_REVISION ? pickStatus(source.status) : "pending",
    completedAt: typeof source.completedAt === "string" ? source.completedAt : null,
    revision: ONBOARDING_REVISION,
  };
}

export function loadOnboarding(): OnboardingSnapshot {
  const storage = safeStorage();
  if (!storage) return { ...DEFAULT_SNAPSHOT };
  try {
    const raw = storage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SNAPSHOT };
    return normalizeOnboarding(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SNAPSHOT };
  }
}

/** Persists onboarding state. Returns whether the write succeeded. */
export function saveOnboarding(snapshot: OnboardingSnapshot): boolean {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    storage.setItem(
      ONBOARDING_STORAGE_KEY,
      JSON.stringify({ version: ONBOARDING_SCHEMA_VERSION, state: snapshot }),
    );
    return true;
  } catch {
    return false;
  }
}

/** Removes the onboarding payload only (campaign and settings untouched). */
export function clearOnboarding(): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(ONBOARDING_STORAGE_KEY);
  } catch {
    /* ignore storage failures */
  }
}
