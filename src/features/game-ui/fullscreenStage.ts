import { useSyncExternalStore } from "react";

/**
 * Fullscreen plumbing for the gameplay screen.
 *
 * The Fullscreen API only paints the fullscreen element and its descendants, so
 * the fullscreen root has to be the *stage* that contains the Phaser canvas plus
 * every React overlay (HUD, controller, interact button, pause menu).
 *
 * Dialogs (Settings, Journal) are mounted at the application root, i.e. *outside*
 * the stage subtree, so a React context cannot reach them. A tiny external store
 * is used instead: the stage registers its DOM element here and every consumer —
 * inside or outside the subtree — reads the same snapshot.
 */

interface FullscreenDocument extends Document {
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenElement?: Element | null;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export const FULLSCREEN_EVENTS = ["fullscreenchange", "webkitfullscreenchange"] as const;

export interface StageSnapshot {
  /** Current stage root element, used as the portal target while fullscreen. */
  root: HTMLElement | null;
  isFullscreen: boolean;
  canFullscreen: boolean;
}

type Listener = () => void;

let snapshot: StageSnapshot = { root: null, isFullscreen: false, canFullscreen: false };
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) listener();
}

function setSnapshot(patch: Partial<StageSnapshot>): void {
  const next = { ...snapshot, ...patch };
  if (
    next.root === snapshot.root &&
    next.isFullscreen === snapshot.isFullscreen &&
    next.canFullscreen === snapshot.canFullscreen
  ) {
    return;
  }
  snapshot = next;
  emit();
}

function getStageSnapshot(): StageSnapshot {
  return snapshot;
}

function subscribeStage(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The element the browser is currently showing fullscreen, if any. */
export function resolveFullscreenElement(): Element | null {
  if (typeof document === "undefined") return null;
  const doc = document as FullscreenDocument;
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function canUseFullscreen(element: HTMLElement | null): boolean {
  if (typeof document === "undefined") return false;
  const doc = document as FullscreenDocument;
  return (
    Boolean(document.fullscreenEnabled) ||
    typeof (element as FullscreenElement | null)?.webkitRequestFullscreen === "function" ||
    typeof doc.webkitExitFullscreen === "function"
  );
}

/** Called by {@link GameplayStage} on mount and unmount. */
export function registerStage(element: HTMLElement | null): void {
  setSnapshot({
    root: element,
    canFullscreen: canUseFullscreen(element),
    isFullscreen: Boolean(element) && resolveFullscreenElement() === element,
  });
}

/** Re-reads the browser fullscreen element. Called on every fullscreenchange. */
export function syncFullscreenState(): void {
  const { root } = snapshot;
  setSnapshot({ isFullscreen: Boolean(root) && resolveFullscreenElement() === root });
}

/** Toggles fullscreen for the registered stage element. */
export function toggleStageFullscreen(): void {
  const doc = document as FullscreenDocument;
  const root = snapshot.root as FullscreenElement | null;
  const active = resolveFullscreenElement();
  if (active) {
    if (typeof document.exitFullscreen === "function") {
      void Promise.resolve(document.exitFullscreen()).catch(() => undefined);
    } else if (typeof doc.webkitExitFullscreen === "function") {
      void Promise.resolve(doc.webkitExitFullscreen()).catch(() => undefined);
    }
    return;
  }
  if (!root) return;
  if (typeof root.requestFullscreen === "function") {
    void Promise.resolve(root.requestFullscreen()).catch(() => undefined);
  } else if (typeof root.webkitRequestFullscreen === "function") {
    void Promise.resolve(root.webkitRequestFullscreen()).catch(() => undefined);
  }
}

/** Stage state for the gameplay screen (isFullscreen, canFullscreen, root). */
export function useFullscreenStage(): StageSnapshot {
  return useSyncExternalStore(subscribeStage, getStageSnapshot, getStageSnapshot);
}

/**
 * Portal target for dialogs.
 *
 * While the stage is fullscreen, dialogs must render *inside* the fullscreen
 * element or the browser will not paint them; otherwise they render into the
 * document body as usual.
 */
export function useDialogContainer(): HTMLElement | null {
  const { isFullscreen, root } = useFullscreenStage();
  return isFullscreen ? root : null;
}
