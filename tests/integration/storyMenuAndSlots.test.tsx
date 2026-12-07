import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "@/app/App";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { createSlot, loadSlots, SLOTS_KEY } from "@/services/storage/saveSlots";

/**
 * Phaser reads canvas/WebGL on import; these tests only exercise React routing
 * and rendering, so the game factory is stubbed exactly as in the navigation
 * suite.
 */
vi.mock("@/game/config/gameConfig", () => ({
  createGame: () => ({ destroy: vi.fn() }),
}));

const reset = (): void => {
  useAppStore.getState().resetSession();
  useGameStore.setState({
    ...createDefaultDomainState(),
    saveStatus: "idle",
    lastSavedAt: null,
    hydrated: true,
  });
  localStorage.clear();
};

async function openMenu(): Promise<void> {
  render(<App />);
  useAppStore.getState().navigate("menu");
  await screen.findByRole("button", { name: /Mulai Campaign/i });
}

describe("Main Menu Story Mode feature card", () => {
  beforeEach(reset);
  afterEach(cleanup);

  it("renders a dedicated Story Mode hero panel with a NEW ADVENTURE state", async () => {
    await openMenu();
    const hero = screen.getByRole("region", { name: /Story Mode/i });
    expect(within(hero).getByText("Story Mode")).toBeTruthy();
    expect(within(hero).getByText("NEW ADVENTURE")).toBeTruthy();
    expect(within(hero).getByText(/Jelajahi dunia, temui karakter, pecahkan misteri/i)).toBeTruthy();
  });

  it("shows STORY IN PROGRESS when a story slot holds progress", async () => {
    reset();
    createSlot("slot-2", "story");
    await openMenu();
    const hero = screen.getByRole("region", { name: /Story Mode/i });
    expect(within(hero).getByText("STORY IN PROGRESS")).toBeTruthy();
    expect(within(hero).getByRole("button", { name: /Lanjutkan Story/i })).toBeTruthy();
  });

  it("opens save slot selection instead of starting gameplay immediately", async () => {
    const user = userEvent.setup();
    await openMenu();
    const hero = screen.getByRole("region", { name: /Story Mode/i });
    await user.click(within(hero).getByRole("button", { name: /Mulai Petualangan/i }));

    expect(useAppStore.getState().screen).toBe("save-slots");
    expect(useAppStore.getState().saveSlotMode).toBe("story");
    expect(await screen.findByRole("heading", { name: /Pilih Slot Simpanan/i })).toBeTruthy();
  });

  it("keeps Mission Mode entry working and routes it to mission slots", async () => {
    const user = userEvent.setup();
    await openMenu();
    await user.click(screen.getByRole("button", { name: /Mulai Campaign/i }));
    expect(useAppStore.getState().screen).toBe("save-slots");
    expect(useAppStore.getState().saveSlotMode).toBe("mission");
  });
});

describe("Save Slot Selection screen", () => {
  beforeEach(reset);
  afterEach(cleanup);

  it("shows exactly three slots for the requested mode", async () => {
    await openMenu();
    useAppStore.getState().openSaveSlots("story");
    const slots = await screen.findAllByRole("article");
    expect(slots).toHaveLength(3);
  });

  it("shows Empty Save Slot copy for empty slots", async () => {
    await openMenu();
    useAppStore.getState().openSaveSlots("mission");
    expect((await screen.findAllByRole("heading", { name: "Slot kosong" })).length).toBe(3);
  });

  it("offers a new-game action on an empty slot", async () => {
    const user = userEvent.setup();
    await openMenu();
    useAppStore.getState().openSaveSlots("story");
    const buttons = await screen.findAllByRole("button", { name: /Permainan baru di slot ini/i });
    expect(buttons.length).toBe(3);
    await user.click(buttons[0]);
    expect(await screen.findByRole("dialog")).toBeTruthy();
  });

  it("does not allow continuing a slot owned by the other mode", async () => {
    createSlot("slot-1", "mission");
    await openMenu();
    useAppStore.getState().openSaveSlots("story");
    const disabled = await screen.findAllByRole("button", { name: /— Misi/i });
    expect(disabled.every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
  });

  it("asks for explicit confirmation before deleting a slot", async () => {
    const user = userEvent.setup();
    createSlot("slot-2", "story");
    await openMenu();
    useAppStore.getState().openSaveSlots("story");

    await user.click(await screen.findByRole("button", { name: /Hapus slot 2/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/tidak dapat dibatalkan/i)).toBeTruthy();

    await user.click(within(dialog).getByRole("button", { name: /Ya, hapus simpanan/i }));
    const slots = loadSlots();
    expect(slots.slots[1]?.state).toBeNull();
    expect(window.localStorage.getItem(SLOTS_KEY)).not.toBeNull();
  });

  it("returns to the menu without touching slot data", async () => {
    const user = userEvent.setup();
    createSlot("slot-1", "story");
    await openMenu();
    useAppStore.getState().openSaveSlots("story");
    await user.click(await screen.findByRole("button", { name: /Kembali ke Menu/i }));
    expect(useAppStore.getState().screen).toBe("menu");
    expect(loadSlots().slots[0]?.mode).toBe("story");
  });
});
