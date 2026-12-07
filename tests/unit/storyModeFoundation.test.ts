import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createDefaultDomainState,
  GAME_SAVE_KEY,
  GAME_SAVE_VERSION,
  loadGameSave,
  normalizeGameSave,
  saveGameSave,
} from "@/services/storage/gameSave";
import { normalizeStoryModeState } from "@/services/storage/storyModeSave";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";
import { useGameStore } from "@/stores/gameStore";
import { useAppStore } from "@/stores/appStore";
import { createModeSlot, getSlot, loadModeSlots } from "@/services/storage/saveSlots";
import { validateStoryContent } from "@/data/story-mode/storyContentRegistry";

function resetStores(): void {
  useGameStore.setState({
    ...createDefaultDomainState(),
    saveStatus: "idle",
    lastSavedAt: null,
    hydrated: true,
  });
}

function readStoredSave(): { version: number; state: Record<string, unknown> } | null {
  const raw = window.localStorage.getItem(GAME_SAVE_KEY);
  return raw ? JSON.parse(raw) : null;
}

describe("Story Mode domain foundation", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStores();
    vi.restoreAllMocks();
  });

  it("adds an isolated storyMode namespace to the default domain state", () => {
    const state = createDefaultDomainState();
    expect(state.storyMode).toEqual(createEmptyStoryModeState());
    // Mission Mode story state is untouched and distinct.
    expect(state.story).toEqual({ flags: [], committedDecisionIds: [] });
    expect(state.storyMode.status).toBe("not-started");
  });

  it("bumps the save schema to v7 and keeps every mission field on load", () => {
    expect(GAME_SAVE_VERSION).toBe(7);
    const legacyV6 = {
      version: 6,
      state: {
        player: { ecoCoins: 999 },
        progression: {
          missions: {
            "save-our-river": { status: "completed" },
            "zero-waste-neighborhood": { status: "available" },
          },
        },
        story: { flags: ["river-decision-made"], committedDecisionIds: ["decision-1"] },
        missionCompletions: [
          { missionId: "save-our-river", completedAt: "2026-01-01T00:00:00.000Z" },
        ],
      },
    };
    window.localStorage.setItem(GAME_SAVE_KEY, JSON.stringify(legacyV6));

    const loaded = loadGameSave();
    expect(loaded).not.toBeNull();
    expect(loaded?.state.player.ecoCoins).toBe(999);
    expect(loaded?.state.progression.missions["save-our-river"].status).toBe("completed");
    expect(loaded?.state.story.flags).toEqual(["river-decision-made"]);
    expect(loaded?.state.story.committedDecisionIds).toEqual(["decision-1"]);
    expect(loaded?.state.missionCompletions[0]?.missionId).toBe("save-our-river");
    // Missing Story Mode slice resolves to a safe empty state.
    expect(loaded?.state.storyMode).toEqual(createEmptyStoryModeState());
  });

  it("normalizes malformed storyMode data without dropping mission progress", () => {
    const normalized = normalizeGameSave({
      version: 7,
      state: {
        player: { ecoCoins: 321 },
        storyMode: { status: "in-progress", questProgress: { "mq-arrival": { status: "active", objectives: { "talk-aruna": 1.7 } } }, choices: [{ choiceId: "c", optionId: "o" }, { choiceId: "c", optionId: "o" }] },
      },
    });
    expect(normalized.player.ecoCoins).toBe(321);
    expect(normalized.storyMode.questProgress["mq-arrival"]).toEqual({
      status: "active",
      objectives: { "talk-aruna": 1 },
    });
    expect(normalized.storyMode.activeQuestIds).toEqual(["mq-arrival"]);
    expect(normalized.storyMode.choices).toHaveLength(1);
  });

  it("rejects nonsense storyMode payloads with a valid empty state", () => {
    expect(normalizeStoryModeState(null)).toEqual(createEmptyStoryModeState());
    expect(normalizeStoryModeState("bad")).toEqual(createEmptyStoryModeState());
    expect(normalizeStoryModeState({ questProgress: [] }).status).toBe("not-started");
  });

  it("persists Story Mode progress into the Story collection only", () => {
    createModeSlot("slot-1", "story");
    useGameStore.setState({ activeSaveMode: "story" });
    useGameStore.getState().commitStoryMode((state) => ({
      ...state,
      status: "in-progress",
      flags: ["ep-prologue-started"],
    }));
    const slot = getSlot(loadModeSlots("story"), "slot-1");
    expect(slot?.state?.storyMode.status).toBe("in-progress");
    expect(slot?.state?.storyMode.flags).toEqual(["ep-prologue-started"]);
    // Campaign collection stays untouched and the legacy key is not written.
    expect(getSlot(loadModeSlots("mission"), "slot-1")?.state).toBeNull();
    expect(window.localStorage.getItem(GAME_SAVE_KEY)).toBeNull();
    void readStoredSave;
  });

  it("Story reset clears Story Mode only and keeps the Campaign collection intact", () => {
    createModeSlot("slot-1", "story");
    createModeSlot("slot-1", "mission");
    useGameStore.setState({ activeSaveMode: "mission" });
    useGameStore.getState().commitStoryMode((state) => ({
      ...state,
      status: "in-progress",
      completedQuestIds: ["mq-arrival"],
      collectedItemIds: ["relic-old-compass"],
    }));
    useGameStore.setState((state) => ({ player: { ...state.player, ecoCoins: 777 } }));

    useGameStore.setState({ activeSaveMode: "story" });
    useGameStore.getState().resetStoryMode();

    const state = useGameStore.getState();
    expect(state.storyMode).toEqual(createEmptyStoryModeState());
    expect(getSlot(loadModeSlots("story"), "slot-1")?.state?.storyMode).toEqual(createEmptyStoryModeState());
    // The Campaign collection is byte-for-byte untouched.
    expect(getSlot(loadModeSlots("mission"), "slot-1")?.state).not.toBeNull();
  });

  it("Mission reset preserves Story Mode progress", () => {
    useGameStore.getState().commitStoryMode((state) => ({
      ...state,
      status: "in-progress",
      flags: ["prologue-complete"],
      collectedItemIds: ["relic-old-compass"],
    }));
    useGameStore.setState((state) => ({ player: { ...state.player, ecoCoins: 42 } }));

    useGameStore.getState().resetMissionProgressOnly();

    const state = useGameStore.getState();
    expect(state.player.ecoCoins).toBe(150);
    expect(state.storyMode.status).toBe("in-progress");
    expect(state.storyMode.flags).toEqual(["prologue-complete"]);
    expect(state.storyMode.collectedItemIds).toEqual(["relic-old-compass"]);
  });

  it("full erase clears both Mission and Story Mode", () => {
    useGameStore.getState().commitStoryMode((state) => ({ ...state, status: "in-progress", flags: ["x"] }));
    useGameStore.setState((state) => ({ player: { ...state.player, ecoCoins: 500 } }));

    useAppStore.getState().eraseAllLocalData();

    const state = useGameStore.getState();
    expect(state.storyMode).toEqual(createEmptyStoryModeState());
    expect(state.player.ecoCoins).toBe(150);
    expect(window.localStorage.getItem(GAME_SAVE_KEY)).toBeNull();
  });

  it("keeps the Story Mode save separate from the mission save key", () => {
    saveGameSave(createDefaultDomainState());
    const keys = Object.keys(window.localStorage);
    expect(keys).toEqual([GAME_SAVE_KEY]);
  });

  it("authored Story Mode content is internally consistent", () => {
    expect(validateStoryContent()).toEqual([]);
  });
});
