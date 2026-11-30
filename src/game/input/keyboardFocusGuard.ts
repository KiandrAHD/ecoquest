/**
 * Focus-aware guard for Phaser keyboard capture.
 *
 * Phaser's `KeyboardPlugin.addKeys("W,A,S,D,E,SPACE")` and `createCursorKeys()`
 * register key *captures* on the global `KeyboardManager`. While capturing,
 * Phaser calls `event.preventDefault()` on those non-modified keydown/keyup
 * events, which stops the browser from inserting the character into a focused
 * `<input>`, `<textarea>`, `<select>`, or `contenteditable` element. That is why
 * the Adventure Journal reflection editor silently swallowed `A`, `W`, `S`, `D`,
 * `E`, and `Space`.
 *
 * This guard suspends the whole keyboard manager while an editable element has
 * focus, so native typing, selection, copy/paste, `Ctrl+A`, undo/redo, and IME
 * composition work normally. When focus leaves the editable element the manager
 * is restored and Phaser's key states are reset so a key held during the switch
 * cannot cause a stuck movement direction.
 */

const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT", "OPTION"]);

/**
 * Returns `true` when the DOM node belongs to an element the user can type into
 * or otherwise drive with the keyboard as regular text/content editing.
 */
export function isEditableElement(target: EventTarget | null | undefined): boolean {
  if (typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) return false;
  // `isContentEditable` is not implemented by every DOM environment (jsdom), so
  // the attribute is checked too.
  const contentEditable = target.getAttribute?.("contenteditable");
  if (target.isContentEditable || contentEditable === "" || contentEditable === "true" || contentEditable === "plaintext-only") {
    return true;
  }
  return EDITABLE_TAGS.has(target.tagName);
}

type MutableManager = { enabled: boolean };

/**
 * Suspends Phaser keyboard processing (including key capture) while any editable
 * element is focused, and restores it afterwards.
 *
 * @returns cleanup function that removes the listeners and restores the manager.
 */
export function attachKeyboardFocusGuard(keyboard: Phaser.Input.Keyboard.KeyboardPlugin): () => void {
  const manager = keyboard.manager as (Phaser.Input.Keyboard.KeyboardManager & MutableManager) | undefined;
  if (!manager) return () => {};

  // Remember the state Phaser was in so we only ever restore what we changed.
  const initialManagerEnabled = manager.enabled;
  const initialPluginEnabled = keyboard.enabled;
  let suspended = false;

  const suspend = (): void => {
    if (suspended) return;
    suspended = true;
    // `manager.enabled = false` short-circuits the native keydown/keyup handlers:
    // no queueing, no `preventDefault`, no gameplay key dispatch.
    manager.enabled = false;
    keyboard.enabled = false;
  };

  const resume = (): void => {
    if (!suspended) return;
    suspended = false;
    manager.enabled = initialManagerEnabled;
    keyboard.enabled = initialPluginEnabled;
    // Keys released while suspended never reach Phaser; clear them so the player
    // does not keep walking after the journal closes.
    keyboard.resetKeys();
  };

  const syncWithActiveElement = (): void => {
    if (isEditableElement(document.activeElement)) suspend();
    else resume();
  };

  const onFocusIn = (event: FocusEvent): void => {
    if (isEditableElement(event.target)) suspend();
    else resume();
  };

  const onFocusOut = (): void => {
    // The next `focusin` (if any) refines the decision; this only releases the
    // manager when focus truly left the editable element.
    if (!isEditableElement(document.activeElement)) resume();
  };

  document.addEventListener("focusin", onFocusIn, true);
  document.addEventListener("focusout", onFocusOut, true);

  // An editable element may already be focused when the guard attaches (for
  // example when the journal opens before the world scene finished booting).
  syncWithActiveElement();

  return () => {
    document.removeEventListener("focusin", onFocusIn, true);
    document.removeEventListener("focusout", onFocusOut, true);
    if (suspended) {
      suspended = false;
      manager.enabled = initialManagerEnabled;
      keyboard.enabled = initialPluginEnabled;
    }
  };
}
