import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { VirtualController } from "@/features/game-ui/VirtualController";
import { InteractButton } from "@/features/game-ui/InteractButton";
import { PauseMenu } from "@/features/game-ui/PauseMenu";
import { MissionBriefing } from "@/features/missions/guidance/MissionBriefing";
import { DistrictMissionCard } from "@/features/districts/DistrictMissionCard";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";
import { DISTRICTS } from "@/data/districts";
import { MISSIONS } from "@/data/missions";
import type { InteractTarget } from "@/stores/appStore";

const RIVER = MISSION_DEFINITIONS[0];
const RIVER_DISTRICT = DISTRICTS.find((district) => district.missionId === "save-our-river") ?? DISTRICTS[0];
const RIVER_MISSION = MISSIONS.find((mission) => mission.id === "save-our-river") ?? MISSIONS[0];

const TARGET: InteractTarget = {
  objectId: "river-hotspot",
  label: "Sampah di tepi sungai",
  prompt: "Periksa tumpukan sampah",
  objectType: "hotspot",
};

beforeEach(() => {
  useAppStore.getState().resetSession();
});

afterEach(() => {
  cleanup();
  useAppStore.getState().resetSession();
});

describe("VirtualController keyboard operability (BUG-12)", () => {
  it("emits movement while Enter is held and stops on key-up", () => {
    const received: Array<Record<string, boolean>> = [];
    const off = gameBridge.on(GAME_EVENTS.PLAYER_INPUT, (payload) =>
      received.push(payload as unknown as Record<string, boolean>),
    );
    render(<VirtualController />);
    const up = screen.getByRole("button", { name: /Bergerak ke atas/i });

    fireEvent.keyDown(up, { key: "Enter" });
    fireEvent.keyUp(up, { key: "Enter" });
    off();

    expect(received.length).toBeGreaterThanOrEqual(2);
    expect(received[0].up).toBe(true);
    expect(received[received.length - 1].up).toBe(false);
  });

  it("does not move while disabled", () => {
    const received: Array<Record<string, boolean>> = [];
    const off = gameBridge.on(GAME_EVENTS.PLAYER_INPUT, (payload) =>
      received.push(payload as unknown as Record<string, boolean>),
    );
    render(<VirtualController disabled />);
    fireEvent.keyDown(screen.getByRole("button", { name: /Bergerak ke kiri/i }), { key: " " });
    off();
    expect(received).toHaveLength(0);
  });
});

describe("InteractButton keyboard operability (BUG-12)", () => {
  it("emits an interact request on a native click (keyboard Enter/Space)", () => {
    const onInteract = vi.fn();
    const off = gameBridge.on(GAME_EVENTS.REQUEST_INTERACT, onInteract);
    render(<InteractButton target={TARGET} />);

    fireEvent.click(screen.getByRole("button", { name: /Interaksi: Sampah/i }));
    off();

    expect(onInteract).toHaveBeenCalledTimes(1);
  });

  it("does not emit while paused or when no target is in range", () => {
    const onInteract = vi.fn();
    const off = gameBridge.on(GAME_EVENTS.REQUEST_INTERACT, onInteract);
    const { rerender } = render(<InteractButton target={TARGET} paused />);
    fireEvent.click(screen.getByRole("button", { name: /Interaksi: Sampah/i }));
    rerender(<InteractButton target={null} />);
    off();
    expect(onInteract).not.toHaveBeenCalled();
  });
});

describe("PauseMenu focus trap (BUG-11)", () => {
  it("moves focus into the dialog and keeps Tab inside it", async () => {
    render(<PauseMenu open visited={1} total={3} onResume={() => {}} onRestart={() => {}} onExit={() => {}} />);
    const dialog = screen.getByRole("dialog");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

    const focusables = Array.from(dialog.querySelectorAll<HTMLElement>("button:not([disabled])"));
    const last = focusables[focusables.length - 1];
    last.focus();
    fireEvent.keyDown(document.activeElement!, { key: "Tab", shiftKey: false });
    expect(dialog.contains(document.activeElement)).toBe(true);
  });
});

describe("MissionBriefing focus trap (BUG-11)", () => {
  it("keeps Tab inside the briefing dialog", async () => {
    render(
      <MissionBriefing mission={RIVER} onStart={() => {}} onHowToPlay={() => {}} onSkip={() => {}} />,
    );
    const dialog = screen.getByRole("dialog");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

    const buttons = Array.from(dialog.querySelectorAll<HTMLElement>("button:not([disabled])"));
    const last = buttons[buttons.length - 1];
    last.focus();
    fireEvent.keyDown(document.activeElement!, { key: "Tab", shiftKey: false });
    expect(dialog.contains(document.activeElement)).toBe(true);
  });
});

describe("DistrictMissionCard semantics (BUG-13)", () => {
  it("exposes a single interactive control instead of a button-in-button", () => {
    const onOpen = vi.fn();
    render(
      <DistrictMissionCard
        district={RIVER_DISTRICT}
        mission={RIVER_MISSION}
        status="available"
        onOpen={onOpen}
      />,
    );

    // No nested interactive container: the only button is the CTA.
    expect(screen.getAllByRole("button")).toHaveLength(1);
    const buttons = screen.getAllByRole("button");
    expect(buttons[0].closest('[role="button"]')).toBeNull();

    fireEvent.click(buttons[0]);
    expect(onOpen).toHaveBeenCalledWith(RIVER_DISTRICT);
  });
});
