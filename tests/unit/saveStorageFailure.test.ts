import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  GAME_SAVE_KEY,
  GAME_SAVE_VERSION,
  clearGameSave,
  createDefaultDomainState,
  hasGameSave,
  loadGameSave,
  saveGameSave,
} from "@/services/storage/gameSave";

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("future save version handling", () => {
  it("refuses to load a save written by a newer schema instead of guessing its shape", () => {
    localStorage.setItem(
      GAME_SAVE_KEY,
      JSON.stringify({ version: GAME_SAVE_VERSION + 1, savedAt: "2030-01-01T00:00:00.000Z", state: {} }),
    );
    expect(loadGameSave()).toBeNull();
  });

  it("loads a save at the current schema version", () => {
    localStorage.setItem(
      GAME_SAVE_KEY,
      JSON.stringify({ version: GAME_SAVE_VERSION, savedAt: "2026-01-01T00:00:00.000Z", state: {} }),
    );
    const loaded = loadGameSave();
    expect(loaded).not.toBeNull();
    expect(loaded?.state).toEqual(createDefaultDomainState());
  });
});

describe("storage failure resilience", () => {
  it("save returns false when the write throws (quota/unavailable) and does not throw", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError");
    });
    expect(() => saveGameSave(createDefaultDomainState())).not.toThrow();
    expect(saveGameSave(createDefaultDomainState())).toBe(false);
  });

  it("load returns null when reading throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("SecurityError");
    });
    expect(loadGameSave()).toBeNull();
    expect(hasGameSave()).toBe(false);
  });

  it("clear never throws when removal fails", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new DOMException("SecurityError");
    });
    expect(() => clearGameSave()).not.toThrow();
  });

  it("load returns null for corrupt JSON", () => {
    localStorage.setItem(GAME_SAVE_KEY, "{ not valid json");
    expect(loadGameSave()).toBeNull();
  });
});

describe("clear isolation", () => {
  it("removes only the EcoQuest save key, never unrelated storage", () => {
    localStorage.setItem("other.app", "keep me");
    saveGameSave(createDefaultDomainState());
    expect(hasGameSave()).toBe(true);

    clearGameSave();

    expect(localStorage.getItem(GAME_SAVE_KEY)).toBeNull();
    expect(localStorage.getItem("other.app")).toBe("keep me");
  });
});
