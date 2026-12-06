import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createDefaultDomainState,
  GAME_SAVE_KEY,
  loadGameSave,
  saveGameSave,
} from "@/services/storage/gameSave";
import {
  createSlot,
  deleteSlot,
  getSlot,
  isSlotCompatible,
  loadSlots,
  saveSlots,
  SAVE_SLOT_IDS,
  SLOTS_KEY,
  SLOTS_VERSION,
  writeSlotState,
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
    saveStatus: "idle",
    lastSavedAt: null,
    hydrated: true,
  });
  useAppStore.setState({ screen: "menu", saveSlotMode: null, selectedMissionId: null, selectedDistrictId: null });
}

describe("save slots: three-slot lifecycle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStores();
    vi.restoreAllMocks();
  });

  it("always exposes exactly three canonical slots, even with no storage", () => {
    const slots = loadSlots();
    expect(slots.slots).toHaveLength(3);
    expect(slots.slots.map((slot) => slot.id)).toEqual([...SAVE_SLOT_IDS]);
    expect(slots.slots.every((slot) => slot.state === null)).toBe(true);
    expect(slots.version).toBe(SLOTS_VERSION);
    expect(slots.activeSlotId).toBeNull();
  });

  it("creates a story slot without touching mission slots", () => {
    expect(createSlot("slot-1", "story")).not.toBeNull();
    const slots = loadSlots();
    expect(getSlot(slots, "slot-1")?.mode).toBe("story");
    expect(getSlot(slots, "slot-2")?.state).toBeNull();
    expect(getSlot(slots, "slot-3")?.state).toBeNull();
  });

  it("enforces mode isolation: a mission slot cannot be loaded as story", () => {
    createSlot("slot-1", "mission");
    const slot = getSlot(loadSlots(), "slot-1");
    expect(isSlotCompatible(slot, "mission")).toBe(true);
    expect(isSlotCompatible(slot, "story")).toBe(false);
  });

  it("keeps autosave writes scoped to the target slot only", () => {
    createSlot("slot-1", "mission");
    createSlot("slot-2", "story");
    const before = loadSlots();
    const slot2StateBefore = JSON.stringify(getSlot(before, "slot-2")?.state);

    const next = createDefaultDomainState();
    next.player.ecoCoins = 4242;
    expect(writeSlotState("slot-1", next)).toBe(true);

    const after = loadSlots();
    expect(getSlot(after, "slot-1")?.state?.player.ecoCoins).toBe(4242);
    expect(JSON.stringify(getSlot(after, "slot-2")?.state)).toBe(slot2StateBefore);
    expect(after.activeSlotId).toBe("slot-1");
  });

  it("accumulates playtime when a slot is written", () => {
    createSlot("slot-1", "story");
    writeSlotState("slot-1", createDefaultDomainState(), { playtimeDeltaMs: 90_000 });
    const slot = getSlot(loadSlots(), "slot-1");
    expect(slot?.playtimeMs).toBe(90_000);
    expect(formatPlaytime(90_000)).toBe("1 mnt");
  });

  it("deletes one slot without affecting the others", () => {
    createSlot("slot-1", "mission");
    createSlot("slot-2", "story");
    expect(deleteSlot("slot-1")).toBe(true);

    const slots = loadSlots();
    expect(getSlot(slots, "slot-1")?.state).toBeNull();
    expect(getSlot(slots, "slot-1")?.mode).toBeNull();
    expect(getSlot(slots, "slot-2")?.mode).toBe("story");
    expect(getSlot(slots, "slot-2")?.state).not.toBeNull();
  });

  it("clears the active pointer when the active slot is deleted", () => {
    createSlot("slot-3", "mission");
    expect(loadSlots().activeSlotId).toBe("slot-3");
    deleteSlot("slot-3");
    expect(loadSlots().activeSlotId).toBeNull();
  });

  it("survives a reload with identical content", () => {
    createSlot("slot-2", "story");
    const initial = loadSlots();
    const reloaded = loadSlots();
    expect(reloaded.activeSlotId).toBe(initial.activeSlotId);
    expect(reloaded.slots.map((slot) => slot.id)).toEqual(initial.slots.map((slot) => slot.id));
    expect(reloaded.slots.map((slot) => slot.mode)).toEqual(initial.slots.map((slot) => slot.mode));
  });

  it("repairs a corrupt slots payload instead of throwing", () => {
    window.localStorage.setItem(SLOTS_KEY, "{not json");
    const slots = loadSlots();
    expect(slots.slots).toHaveLength(3);
    expect(slots.slots.every((slot) => slot.state === null)).toBe(true);
  });

  it("rejects a slots payload with the wrong slot count", () => {
    window.localStorage.setItem(
      SLOTS_KEY,
      JSON.stringify({ version: 1, activeSlotId: null, slots: [{ id: "slot-1" }] }),
    );
    expect(loadSlots().slots).toHaveLength(3);
  });

  it("rejects a future slots schema version", () => {
    window.localStorage.setItem(
      SLOTS_KEY,
      JSON.stringify({ version: 99, activeSlotId: null, slots: [] }),
    );
    expect(loadSlots().version).toBe(SLOTS_VERSION);
    expect(loadSlots().slots).toHaveLength(3);
  });

  it("reports a failed storage write instead of throwing", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(saveSlots({ version: 1, activeSlotId: null, slots: [] })).toBe(false);
    spy.mockRestore();
  });
});

describe("save slots: legacy migration", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStores();
    vi.restoreAllMocks();
  });

  it("migrates a legacy mission save into slot 1 and keeps the legacy key", () => {
    const legacyState = createDefaultDomainState();
    legacyState.player.ecoCoins = 777;
    legacyState.progression.missions["save-our-river"] = {
      ...legacyState.progression.missions["save-our-river"],
      status: "completed",
    } as never;
    saveGameSave(legacyState);

    const slots = loadSlots();
    const slot1 = getSlot(slots, "slot-1");
    expect(slot1?.state?.player.ecoCoins).toBe(777);
    expect(slot1?.mode).toBe("mission");
    // The legacy key is a recovery backup and must still exist.
    expect(window.localStorage.getItem(GAME_SAVE_KEY)).not.toBeNull();
    expect(loadGameSave()?.state.player.ecoCoins).toBe(777);
  });

  it("attrs a story-only legacy save to the story namespace", () => {
    const legacyState = createDefaultDomainState();
    legacyState.storyMode = {
      ...legacyState.storyMode,
      status: "in-progress",
    };
    saveGameSave(legacyState);

    const slot = getSlot(loadSlots(), "slot-1");
    expect(slot?.mode).toBe("story");
    expect(slot?.state?.storyMode.status).toBe("in-progress");
  });

  it("is idempotent: a second load does not re-migrate or duplicate", () => {
    saveGameSave(createDefaultDomainState());
    const first = loadSlots();
    const second = loadSlots();
    expect(second.slots.filter((slot) => slot.state !== null)).toHaveLength(
      first.slots.filter((slot) => slot.state !== null).length,
    );
    expect(second.activeSlotId).toBe(first.activeSlotId);
  });

  it("does not migrate when a slots payload already exists", () => {
    saveGameSave(createDefaultDomainState());
    window.localStorage.setItem(
      SLOTS_KEY,
      JSON.stringify({
        version: SLOTS_VERSION,
        activeSlotId: null,
        slots: [
          { id: "slot-1", mode: "story", name: "Cerita", state: createDefaultDomainState() },
          { id: "slot-2", mode: null, name: "", state: null },
          { id: "slot-3", mode: null, name: "", state: null },
        ],
      }),
    );
    expect(getSlot(loadSlots(), "slot-1")?.mode).toBe("story");
  });
});

describe("save slot screen actions", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStores();
    vi.restoreAllMocks();
  });

  it("starts a new story game in an empty slot and navigates to story-mode", () => {
    expect(startNewGameInSlot("slot-1", "story")).toBe(true);
    expect(listSlots().filter(slotIsOccupied)).toHaveLength(1);
    expect(useAppStore.getState().screen).toBe("story-mode");
    expect(loadSlots().activeSlotId).toBe("slot-1");
  });

  it("starts a new mission game and navigates to the world map", () => {
    expect(startNewGameInSlot("slot-2", "mission")).toBe(true);
    expect(useAppStore.getState().screen).toBe("world-map");
  });

  it("refuses to continue a slot of the other mode", () => {
    startNewGameInSlot("slot-1", "story");
    useAppStore.setState({ screen: "menu" });
    expect(continueSlot("slot-1", "mission")).toBe(false);
    expect(useAppStore.getState().screen).toBe("menu");
  });

  it("continues a compatible slot and loads its state into the store", () => {
    startNewGameInSlot("slot-1", "mission");
    const stored = getSlot(loadSlots(), "slot-1");
    expect(stored?.state).not.toBeNull();

    // Mutate the in-memory store, then continue should restore the slot state.
    useGameStore.setState({ player: { ecoCoins: 1 } });
    expect(continueSlot("slot-1", "mission")).toBe(true);
    expect(useGameStore.getState().player.ecoCoins).toBe(stored?.state?.player.ecoCoins);
  });

  it("deletes a slot through the screen action", () => {
    startNewGameInSlot("slot-1", "story");
    expect(deleteSlotById("slot-1")).toBe(true);
    expect(getSlot(loadSlots(), "slot-1")?.state).toBeNull();
  });

  it("reports completion percentage per mode without throwing on empty slots", () => {
    startNewGameInSlot("slot-1", "mission");
    const slot = getSlot(loadSlots(), "slot-1");
    expect(slot).not.toBeNull();
    expect(slotCompletionPercent(slot!)).toBeGreaterThanOrEqual(0);
    expect(slotCompletionPercent(slot!)).toBeLessThanOrEqual(100);
  });
});

describe("autosave targets the active slot", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStores();
    vi.restoreAllMocks();
  });

  it("hydrate prefers the active slot over a stale legacy save", () => {
    createSlot("slot-1", "story");
    const slotState = createDefaultDomainState();
    slotState.player.ecoCoins = 1234;
    writeSlotState("slot-1", slotState);

    const staleLegacy = createDefaultDomainState();
    staleLegacy.player.ecoCoins = 5;
    saveGameSave(staleLegacy);

    useGameStore.getState().hydrate();
    expect(useGameStore.getState().player.ecoCoins).toBe(1234);
  });

  it("hydrate falls back to the legacy save when no slot is active", () => {
    const legacy = createDefaultDomainState();
    legacy.player.ecoCoins = 88;
    saveGameSave(legacy);

    useGameStore.getState().hydrate();
    expect(useGameStore.getState().player.ecoCoins).toBe(88);
  });
});
