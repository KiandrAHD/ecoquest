import { beforeEach, describe, expect, it } from "vitest";
import { TUTORIAL_CHAPTERS, TUTORIAL_VIDEO } from "@/data/tutorialContent";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { hasResumableProgress } from "@/data/tutorialContent";

declare global {
  interface Window {
    __ECOQUEST_GAME__?: unknown;
  }
}

describe("phase 8 HowToPlay video configuration", () => {
  it("stays honest when no recorded file exists", () => {
    expect(TUTORIAL_VIDEO.available).toBe(false);
    expect(TUTORIAL_VIDEO.sources.length).toBeGreaterThan(0);
    expect(TUTORIAL_VIDEO.subtitleTracks[0]).toMatchObject({ srcLang: "id", label: "Bahasa Indonesia" });
  });

  it("defines six storyboard chapters covering the required lesson flow", () => {
    expect(TUTORIAL_CHAPTERS.map((chapter) => chapter.illustration)).toEqual([
      "welcome", "move", "interact", "objective", "minigame", "decision",
    ]);
    expect(TUTORIAL_CHAPTERS.every((chapter) => chapter.points.length >= 3)).toBe(true);
  });

  it("detects resumable progress only after actual migration-relevant progress", () => {
    expect(hasResumableProgress({ missionCompletions: 0, hasInProgressOrCompleted: false })).toBe(false);
    expect(hasResumableProgress({ missionCompletions: 0, hasInProgressOrCompleted: true })).toBe(true);
    expect(hasResumableProgress({ missionCompletions: 1, hasInProgressOrCompleted: false })).toBe(true);
  });
});

describe("onboarding storage and existing save compatibility", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAppStore.getState().resetSession();
    useGameStore.getState().resetProgress();
  });

  it("does not alter the versioned campaign save shape", async () => {
    const { normalizeGameSave, GAME_SAVE_VERSION } = await import("@/services/storage/gameSave");
    const state = normalizeGameSave({ version: GAME_SAVE_VERSION, state: {} });
    expect(state.player.ecoCoins).toBe(150);
    expect(state.progression.missions["save-our-river"].status).toBe("available");
    expect(GAME_SAVE_VERSION).toBe(6);
  });

  it("loads pending by default and persists complete/skip states", async () => {
    const { loadOnboarding, saveOnboarding, ONBOARDING_STORAGE_KEY } = await import("@/services/storage/onboardingStorage");
    expect(loadOnboarding().status).toBe("pending");
    expect(saveOnboarding({ status: "completed", completedAt: "2026-12-06T00:00:00.000Z", revision: 1 })).toBe(true);
    expect(JSON.parse(window.localStorage.getItem(ONBOARDING_STORAGE_KEY) ?? "{}")).toMatchObject({ version: 1 });
    expect(loadOnboarding()).toMatchObject({ status: "completed", completedAt: "2026-12-06T00:00:00.000Z" });
    expect(saveOnboarding({ status: "skipped", completedAt: null, revision: 1 })).toBe(true);
    expect(loadOnboarding().status).toBe("skipped");
  });

  it("treats corrupt or older-revision payloads as pending without erasing campaign data", async () => {
    const { GAME_SAVE_KEY } = await import("@/services/storage/gameSave");
    const { loadOnboarding, ONBOARDING_STORAGE_KEY } = await import("@/services/storage/onboardingStorage");
    window.localStorage.setItem(GAME_SAVE_KEY, JSON.stringify({ version: 6, state: {} }));
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, "{bad json");
    expect(loadOnboarding().status).toBe("pending");
    expect(window.localStorage.getItem(GAME_SAVE_KEY)).toContain('"version":6');
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify({ version: 1, state: { status: "completed", revision: 0 } }));
    expect(loadOnboarding().status).toBe("pending");
  });
});
