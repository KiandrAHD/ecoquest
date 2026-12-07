import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createDefaultDomainState,
  GAME_SAVE_KEY,
  loadGameSave,
  saveGameSave,
} from "@/services/storage/gameSave";
import {
  CAMPAIGN_ACTIVE_SLOT_KEY,
  CAMPAIGN_SAVES_KEY,
  createModeSlot,
  deleteModeSlot,
  getModeActiveSlot,
  getSlot,
  loadModeSlots,
  MIGRATION_KEY,
  SAVE_SLOT_IDS,
  setModeActiveSlot,
  SLOTS_KEY,
  SLOTS_VERSION,
  STORY_ACTIVE_SLOT_KEY,
  STORY_SAVES_KEY,
  writeModeState,
} from "@/services/storage/saveSlots";
import {
  continueSlot,
  deleteSlotById,
  formatPlaytime,
  listSlots,
  slotCompletionPercent,
  slotIsOccupied,
  startNewGameInSlot,
} from "@/features/save-slots/saveSlotActions";
import { useGameStore } from "@/stores/gameStore";
import { useAppStore } from "@/stores/appStore";

function resetStores(): void {
  useGameStore.setState({
    ...createDefaultDomainState(),
    activeSaveMode: null,
    saveStatus: "idle",
    lastSavedAt: null,
    hydrated: true,
  });
  useAppStore.setState({ screen: "menu", saveSlotMode: null, selectedMissionId: null, selectedDistrictId: null });
}

describe("independent collections: three-slot lifecycle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStores();
    vi.restoreAllMocks();
  });

  it("always exposes exactly three canonical slots per mode, even with no storage", () => {
    for (const mode of ["mission", "story"] as const) {
      const slots = loadModeSlots(mode);
      expect(slots.slots).toHaveLength(3);
      expect(slots.slots.map((slot) => slot.id)).toEqual([...SAVE_SLOT_IDS]);
      expect(slots.slots.every((slot) => slot.state === null)).toBe(true);
      expect(slots.version).toBe(SLOTS_VERSION);
      expect(slots.activeSlotId).toBeNull();
    }
  });

  it("uses distinct storage keys and distinct active-slot pointers", () => {
    expect(CAMPAIGN_SAVES_KEY).not.toBe(STORY_SAVES_KEY);
    expect(CAMPAIGN_ACTIVE_SLOT_KEY).not.toBe(STORY_ACTIVE_SLOT_KEY);

    createModeSlot("slot-1", "mission");
    expect(window.localStorage.getItem(CAMPAIGN_SAVES_KEY)).not.toBeNull();
    expect(window.localStorage.getItem(STORY_SAVES_KEY)).toBeNull();
    expect(window.localStorage.getItem(CAMPAIGN_ACTIVE_SLOT_KEY)).toBe("slot-1");
    expect(window.localStorage.getItem(STORY_ACTIVE_SLOT_KEY)).toBeNull();
  });

  it("creating Campaign Slot 1 leaves Story Slot 1 untouched", () => {
    createModeSlot("slot-1", "mission");
    const story = loadModeSlots("story");
    expect(story.slots[0]?.state).toBeNull();
    expect(story.activeSlotId).toBeNull();
    expect(getSlot(loadModeSlots("mission"), "slot-1")?.state).not.toBeNull();
  });

  it("creating Story Slot 1 leaves Campaign Slot 1 untouched", () => {
    createModeSlot("slot-1", "story");
    const campaign = loadModeSlots("mission");
    expect(campaign.slots[0]?.state).toBeNull();
    expect(campaign.activeSlotId).toBeNull();
    expect(getSlot(loadModeSlots("story"), "slot-1")?.state).not.toBeNull();
  });

  it("writing Campaign state never alters Story storage", () => {
    createModeSlot("slot-1", "mission");
    createModeSlot("slot-1", "story");
    const storyBefore = JSON.stringify(loadModeSlots("story"));
    const campaign = createDefaultDomainState();
    campaign.player.ecoCoins = 4242;
    expect(writeModeState("mission", "slot-1", campaign)).toBe(true);
    expect(getSlot(loadModeSlots("mission"), "slot-1")?.state?.player.ecoCoins).toBe(4242);
    expect(JSON.stringify(loadModeSlots("story"))).toBe(storyBefore);
  });

  it("writing Story state never alters Campaign storage", () => {
    createModeSlot("slot-1", "mission");
    createModeSlot("slot-1", "story");
    const campaignBefore = JSON.stringify(loadModeSlots("mission"));
    const story = createDefaultDomainState();
    story.storyMode = { ...story.storyMode, status: "in-progress" };
    expect(writeModeState("story", "slot-1", story)).toBe(true);
    expect(JSON.stringify(loadModeSlots("mission"))).toBe(campaignBefore);
  });

  it("accumulates playtime when a slot is written", () => {
    createModeSlot("slot-1", "story");
    writeModeState("story", "slot-1", createDefaultDomainState(), 90_000);
    expect(getSlot(loadModeSlots("story"), "slot-1")?.playtimeMs).toBe(90_000);
    expect(formatPlaytime(90_000)).toBe("1 mnt");
  });

  it("deleting one Campaign slot leaves Campaign siblings and Story untouched", () => {
    createModeSlot("slot-1", "mission");
    createModeSlot("slot-2", "mission");
    createModeSlot("slot-1", "story");
    const storyBefore = JSON.stringify(loadModeSlots("story"));

    expect(deleteModeSlot("mission", "slot-1")).toBe(true);

    expect(getSlot(loadModeSlots("mission"), "slot-1")?.state).toBeNull();
    expect(getSlot(loadModeSlots("mission"), "slot-2")?.state).not.toBeNull();
    expect(JSON.stringify(loadModeSlots("story"))).toBe(storyBefore);
  });

  it("deleting one Story slot leaves Story siblings and the Campaign active pointer untouched", () => {
    createModeSlot("slot-1", "story");
    createModeSlot("slot-2", "story");
    createModeSlot("slot-1", "mission");
    expect(loadModeSlots("mission").activeSlotId).toBe("slot-1");

    expect(deleteModeSlot("story", "slot-1")).toBe(true);

    expect(getSlot(loadModeSlots("story"), "slot-1")?.state).toBeNull();
    expect(getSlot(loadModeSlots("story"), "slot-2")?.state).not.toBeNull();
    // The Campaign active pointer is not reset by a Story deletion.
    expect(loadModeSlots("mission").activeSlotId).toBe("slot-1");
  });

  it("clears only the matching mode's active pointer when its active slot is deleted", () => {
    createModeSlot("slot-3", "story");
    expect(getModeActiveSlot("story")?.id).toBe("slot-3");
    deleteModeSlot("story", "slot-3");
    expect(loadModeSlots("story").activeSlotId).toBeNull();
    expect(getModeActiveSlot("story")).toBeNull();
  });

  it("relies on distinct active pointers per mode", () => {
    createModeSlot("slot-1", "mission");
    createModeSlot("slot-2", "story");
    expect(loadModeSlots("mission").activeSlotId).toBe("slot-1");
    expect(loadModeSlots("story").activeSlotId).toBe("slot-2");
    setModeActiveSlot("mission", "slot-3");
    expect(loadModeSlots("mission").activeSlotId).toBe("slot-3");
    expect(loadModeSlots("story").activeSlotId).toBe("slot-2");
  });

  it("survives a reload with identical content", () => {
    createModeSlot("slot-2", "story");
    const initial = loadModeSlots("story");
    const reloaded = loadModeSlots("story");
    expect(reloaded.activeSlotId).toBe(initial.activeSlotId);
    expect(reloaded.slots.map((slot) => slot.id)).toEqual(initial.slots.map((slot) => slot.id));
  });

  it("recovers from corrupt Campaign storage safely", () => {
    window.localStorage.setItem(CAMPAIGN_SAVES_KEY, "{not json");
    const slots = loadModeSlots("mission");
    expect(slots.slots).toHaveLength(3);
    expect(slots.slots.every((slot) => slot.state === null)).toBe(true);
  });

  it("recovers from corrupt Story storage safely", () => {
    window.localStorage.setItem(STORY_SAVES_KEY, "{not json");
    const slots = loadModeSlots("story");
    expect(slots.slots).toHaveLength(3);
    expect(slots.slots.every((slot) => slot.state === null)).toBe(true);
  });

  it("rejects a collection with the wrong slot count or future version", () => {
    window.localStorage.setItem(
      CAMPAIGN_SAVES_KEY,
      JSON.stringify({ version: 1, activeSlotId: null, slots: [{ id: "slot-1" }] }),
    );
    expect(loadModeSlots("mission").slots).toHaveLength(3);
    window.localStorage.setItem(CAMPAIGN_SAVES_KEY, JSON.stringify({ version: 99, activeSlotId: null, slots: [] }));
    expect(loadModeSlots("mission").slots).toHaveLength(3);
  });

  it("reports a failed storage write instead of throwing", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(createModeSlot("slot-1", "mission")).toBeNull();
    spy.mockRestore();
  });

  it("refuses to autosave into an empty slot", () => {
    expect(writeModeState("mission", "slot-1", createDefaultDomainState())).toBe(false);
  });
});

describe("independent collections: legacy migration", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStores();
    vi.restoreAllMocks();
  });

  it("migrates a legacy mission save into Campaign slot 1 and keeps the legacy key", () => {
    const legacyState = createDefaultDomainState();
    legacyState.player.ecoCoins = 777;
    saveGameSave(legacyState);

    const slot1 = getSlot(loadModeSlots("mission"), "slot-1");
    expect(slot1?.state?.player.ecoCoins).toBe(777);
    // Legacy recovery backups are preserved.
    expect(window.localStorage.getItem(GAME_SAVE_KEY)).not.toBeNull();
    expect(loadGameSave()?.state.player.ecoCoins).toBe(777);
  });

  it("routes a story-only legacy save into the Story collection", () => {
    const legacyState = createDefaultDomainState();
    legacyState.storyMode = { ...legacyState.storyMode, status: "in-progress" };
    saveGameSave(legacyState);

    expect(getSlot(loadModeSlots("story"), "slot-1")?.state?.storyMode.status).toBe("in-progress");
    expect(getSlot(loadModeSlots("mission"), "slot-1")?.state).toBeNull();
  });

  it("classifies a mode-tagged legacy collection by its explicit mode", () => {
    window.localStorage.setItem(
      SLOTS_KEY,
      JSON.stringify({
        version: SLOTS_VERSION,
        activeSlotId: "slot-2",
        slots: [
          { id: "slot-1", mode: "mission", name: "Misi", state: createDefaultDomainState() },
          {
            id: "slot-2",
            mode: "story",
            name: "Cerita",
            state: { ...createDefaultDomainState(), storyMode: { ...createDefaultDomainState().storyMode, status: "in-progress" } },
          },
          { id: "slot-3", mode: null, name: "", state: null },
        ],
      }),
    );

    expect(getSlot(loadModeSlots("mission"), "slot-1")?.state).not.toBeNull();
    expect(getSlot(loadModeSlots("story"), "slot-2")?.state?.storyMode.status).toBe("in-progress");
    // The legacy active pointer is attributed to its owning mode.
    expect(loadModeSlots("story").activeSlotId).toBe("slot-2");
  });

  it("is idempotent: a second load neither re-migrates nor duplicates", () => {
    saveGameSave(createDefaultDomainState());
    const first = loadModeSlots("mission");
    const second = loadModeSlots("mission");
    expect(second.slots.filter((slot) => slot.state !== null)).toHaveLength(
      first.slots.filter((slot) => slot.state !== null).length,
    );
    expect(window.localStorage.getItem(MIGRATION_KEY)).toBe("1");
  });

  it("does not overwrite a newer independent slot during migration", () => {
    createModeSlot("slot-1", "mission");
    const campaign = createDefaultDomainState();
    campaign.player.ecoCoins = 5555;
    writeModeState("mission", "slot-1", campaign);
    window.localStorage.removeItem(MIGRATION_KEY);

    const legacyState = createDefaultDomainState();
    legacyState.player.ecoCoins = 1;
    saveGameSave(legacyState);

    expect(getSlot(loadModeSlots("mission"), "slot-1")?.state?.player.ecoCoins).toBe(5555);
  });

  it("projects a dual-domain legacy save into both collections", () => {
    const dual = createDefaultDomainState();
    dual.missionCompletions = [
      { missionId: "save-our-river", completedAt: "2026-01-01T00:00:00.000Z", rewardGranted: true },
    ];
    dual.storyMode = { ...dual.storyMode, status: "in-progress", completedQuestIds: ["mq-arrival"] };
    saveGameSave(dual);
    window.localStorage.removeItem(MIGRATION_KEY);

    const campaignSlot1 = getSlot(loadModeSlots("mission"), "slot-1");
    const storySlot1 = getSlot(loadModeSlots("story"), "slot-1");
    expect(campaignSlot1?.state?.missionCompletions).toHaveLength(1);
    expect(campaignSlot1?.state?.storyMode.status).toBe("not-started");
    expect(storySlot1?.state?.storyMode.status).toBe("in-progress");
    expect(storySlot1?.state?.missionCompletions).toHaveLength(0);
  });

  it("keeps the legacy backup when the legacy collection is corrupt", () => {
    window.localStorage.setItem(SLOTS_KEY, "{not json");
    expect(loadModeSlots("mission").slots).toHaveLength(3);
    expect(window.localStorage.getItem(SLOTS_KEY)).toBe("{not json");
  });
});

describe("independent collections: save slot screen actions", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStores();
    vi.restoreAllMocks();
  });

  it("starts a new story game in an empty slot and navigates to story-mode", () => {
    expect(startNewGameInSlot("slot-1", "story")).toBe(true);
    expect(listSlots("story").filter(slotIsOccupied)).toHaveLength(1);
    expect(useAppStore.getState().screen).toBe("story-mode");
    expect(loadModeSlots("story").activeSlotId).toBe("slot-1");
    // Campaign slots remain empty.
    expect(listSlots("mission").some(slotIsOccupied)).toBe(false);
  });

  it("starts a new campaign game and navigates to the world map", () => {
    expect(startNewGameInSlot("slot-2", "mission")).toBe(true);
    expect(useAppStore.getState().screen).toBe("world-map");
    expect(loadModeSlots("mission").activeSlotId).toBe("slot-2");
  });

  it("continues a Campaign slot and loads its state into the store", () => {
    startNewGameInSlot("slot-1", "mission");
    const stored = getSlot(loadModeSlots("mission"), "slot-1");
    useGameStore.setState({ player: { ecoCoins: 1 } });
    useAppStore.setState({ screen: "menu" });
    expect(continueSlot("slot-1", "mission")).toBe(true);
    expect(useGameStore.getState().player.ecoCoins).toBe(stored?.state?.player.ecoCoins);
  });

  it("continuing a Story slot loads its own story state", () => {
    startNewGameInSlot("slot-1", "story");
    const story = createDefaultDomainState();
    story.storyMode = { ...story.storyMode, status: "in-progress" };
    writeModeState("story", "slot-1", story);
    expect(continueSlot("slot-1", "story")).toBe(true);
    expect(useGameStore.getState().storyMode.status).toBe("in-progress");
  });

  it("deletes a slot through the screen action without touching the other mode", () => {
    startNewGameInSlot("slot-1", "story");
    startNewGameInSlot("slot-1", "mission");
    expect(deleteSlotById("slot-1", "story")).toBe(true);
    expect(getSlot(loadModeSlots("story"), "slot-1")?.state).toBeNull();
    expect(getSlot(loadModeSlots("mission"), "slot-1")?.state).not.toBeNull();
  });

  it("reports completion percentage per mode without throwing on empty slots", () => {
    startNewGameInSlot("slot-1", "mission");
    const slot = getSlot(loadModeSlots("mission"), "slot-1");
    expect(slot).not.toBeNull();
    expect(slotCompletionPercent(slot!, "mission")).toBeGreaterThanOrEqual(0);
    expect(slotCompletionPercent(slot!, "mission")).toBeLessThanOrEqual(100);
  });
});

describe("independent collections: hydration and autosave isolation", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStores();
    vi.restoreAllMocks();
  });

  it("hydrates the selected mode from its own active slot", () => {
    createModeSlot("slot-1", "mission");
    const campaign = createDefaultDomainState();
    campaign.player.ecoCoins = 1234;
    writeModeState("mission", "slot-1", campaign);

    createModeSlot("slot-1", "story");
    const story = createDefaultDomainState();
    story.storyMode = { ...story.storyMode, status: "in-progress" };
    writeModeState("story", "slot-1", story);

    useGameStore.setState({ activeSaveMode: "mission" });
    useGameStore.getState().hydrate("mission");
    expect(useGameStore.getState().player.ecoCoins).toBe(1234);

    useGameStore.getState().hydrate("story");
    expect(useGameStore.getState().storyMode.status).toBe("in-progress");
  });

  it("never writes one mode's autosave into the other mode's slot", () => {
    createModeSlot("slot-1", "mission");
    createModeSlot("slot-1", "story");
    useGameStore.setState({ activeSaveMode: "mission" });

    useGameStore.getState().startMission("save-our-river");
    const storySlot = getSlot(loadModeSlots("story"), "slot-1");
    expect(storySlot?.state?.storyMode.status).toBe("not-started");
    // The Story slot keeps its own fresh default progression, unaffected by the Campaign autosave.
    expect(storySlot?.state?.progression.missions["save-our-river"]?.status).toBe("available");
    expect(getSlot(loadModeSlots("mission"), "slot-1")?.state?.progression.missions["save-our-river"]?.status).toBe("in-progress");
  });

  it("does not write any save until a mode and active slot exist", () => {
    useGameStore.setState({ activeSaveMode: null });
    useGameStore.getState().startMission("save-our-river");
    expect(window.localStorage.getItem(CAMPAIGN_SAVES_KEY)).toBeNull();
    expect(window.localStorage.getItem(STORY_SAVES_KEY)).toBeNull();
    expect(window.localStorage.getItem(GAME_SAVE_KEY)).toBeNull();
  });
});
