import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  attachKeyboardFocusGuard,
  isEditableElement,
} from "@/game/input/keyboardFocusGuard";

/**
 * Regression coverage for the Adventure Journal typing bug: Phaser captured
 * W/A/S/D/E/Space (and cursor keys), calling preventDefault so the reflection
 * textarea could not receive those characters. The guard must suspend the
 * Phaser keyboard while an editable element has focus and restore it after.
 */

interface StubKeyboard {
  enabled: boolean;
  resetKeys: ReturnType<typeof vi.fn>;
  manager: { enabled: boolean };
}

function makeKeyboard(): StubKeyboard {
  return {
    enabled: true,
    resetKeys: vi.fn(),
    manager: { enabled: true },
  };
}

// The guard only touches manager.enabled, keyboard.enabled and resetKeys, so a
// structural stub is enough and keeps Phaser out of jsdom.
function attachStub(stub: StubKeyboard): () => void {
  return attachKeyboardFocusGuard(stub as unknown as Phaser.Input.Keyboard.KeyboardPlugin);
}

function focusElement(element: HTMLElement): void {
  element.focus();
  element.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
}

function blurElement(element: HTMLElement): void {
  element.blur();
  element.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
}

describe("isEditableElement", () => {
  it("mengenali input, textarea, dan select", () => {
    expect(isEditableElement(document.createElement("input"))).toBe(true);
    expect(isEditableElement(document.createElement("textarea"))).toBe(true);
    expect(isEditableElement(document.createElement("select"))).toBe(true);
  });

  it("mengenali contenteditable", () => {
    const div = document.createElement("div");
    div.setAttribute("contenteditable", "true");
    expect(isEditableElement(div)).toBe(true);
  });

  it("menolak elemen non-editable", () => {
    expect(isEditableElement(document.createElement("div"))).toBe(false);
    expect(isEditableElement(document.body)).toBe(false);
    expect(isEditableElement(null)).toBe(false);
  });
});

describe("attachKeyboardFocusGuard", () => {
  let host: HTMLDivElement;
  let textarea: HTMLTextAreaElement;
  let button: HTMLButtonElement;
  let cleanupFns: Array<() => void>;

  beforeEach(() => {
    host = document.createElement("div");
    textarea = document.createElement("textarea");
    button = document.createElement("button");
    host.append(textarea, button);
    document.body.append(host);
    cleanupFns = [];
  });

  afterEach(() => {
    for (const fn of cleanupFns) fn();
    host.remove();
  });

  it("menangguhkan keyboard Phaser saat textarea difokuskan", () => {
    const keyboard = makeKeyboard();
    cleanupFns.push(attachStub(keyboard));

    focusElement(textarea);

    expect(keyboard.manager.enabled).toBe(false);
    expect(keyboard.enabled).toBe(false);
  });

  it("memulihkan keyboard dan mereset tombol saat fokus keluar", () => {
    const keyboard = makeKeyboard();
    cleanupFns.push(attachStub(keyboard));

    focusElement(textarea);
    expect(keyboard.manager.enabled).toBe(false);

    blurElement(textarea);
    focusElement(button);

    expect(keyboard.manager.enabled).toBe(true);
    expect(keyboard.enabled).toBe(true);
    expect(keyboard.resetKeys).toHaveBeenCalled();
  });

  it("langsung menangguhkan bila editable sudah fokus saat attach", () => {
    textarea.focus();
    const keyboard = makeKeyboard();
    cleanupFns.push(attachStub(keyboard));

    expect(keyboard.manager.enabled).toBe(false);
  });

  it("mengembalikan state manager saat cleanup dipanggil", () => {
    const keyboard = makeKeyboard();
    const cleanup = attachStub(keyboard);

    focusElement(textarea);
    cleanup();

    expect(keyboard.manager.enabled).toBe(true);
    expect(keyboard.enabled).toBe(true);
  });

  it("tidak mengganggu antar-textarea (blur lalu fokus lagi tetap tertahan)", () => {
    const other = document.createElement("textarea");
    host.append(other);
    const keyboard = makeKeyboard();
    cleanupFns.push(attachStub(keyboard));

    focusElement(textarea);
    blurElement(textarea);
    focusElement(other);

    expect(keyboard.manager.enabled).toBe(false);
  });
});
