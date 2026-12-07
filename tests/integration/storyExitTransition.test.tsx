import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";

// Phaser cannot boot under jsdom; only the React shell and bridge are exercised.
vi.mock("@/game/config/gameConfig", () => ({
  createGame: () => ({ destroy: vi.fn() }),
}));

import { StoryModeScreen } from "@/features/story-mode/StoryModeScreen";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS, type StorySetRegionPayload } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";

function reset(greenhavenCompleted: boolean): void {
  useAppStore.getState().resetSession();
  const base = createEmptyStoryModeState();
  useGameStore.setState({
    storyMode: {
      ...base,
      status: "in-progress",
      activeRegionId: "greenhaven-village",
      activeEpisodeId: "ep-prologue",
      ...(greenhavenCompleted
        ? { flags: ["prologue-complete"], unlockedRegionIds: ["greenhaven-village", "whispering-woods"] }
        : {}),
      questProgress: greenhavenCompleted
        ? { "mq-arrival": { status: "completed" as const, objectives: {} }, "mq-greenhaven-plan": { status: "completed" as const, objectives: {} } }
        : {},
    },
  });
}

describe("StoryModeScreen region exit transition", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("enables the mobile Interaksi control when the exit is the current target", () => {
    reset(true);
    render(<StoryModeScreen />);
    act(() => {
      gameBridge.emit(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, {
        id: "exit-greenhaven-woods",
        label: "Jalan ke Whispering Woods",
        prompt: "Masuk Whispering Woods",
        kind: "exit",
      });
    });
    const button = screen.getByRole("button", { name: /Masuk Whispering Woods/ });
    expect(button).not.toBeDisabled();
  });

  it("transitions once to the destination with its spawn and activates its main quest", () => {
    reset(true);
    render(<StoryModeScreen />);
    const setRegionPayloads: StorySetRegionPayload[] = [];
    const off = gameBridge.on(GAME_EVENTS.STORY_SET_REGION, (p) => setRegionPayloads.push(p));

    act(() => {
      gameBridge.emit(GAME_EVENTS.STORY_EXIT_ENTERED, {
        exitId: "exit-greenhaven-woods",
        label: "Jalan ke Whispering Woods",
        toRegionId: "whispering-woods",
        toEpisodeId: "ep-woods",
      });
    });

    const state = useGameStore.getState().storyMode;
    expect(state.activeRegionId).toBe("whispering-woods");
    expect(state.activeEpisodeId).toBe("ep-woods");
    expect(state.checkpoint?.regionId).toBe("whispering-woods");
    expect(state.questProgress["mq-woods"]?.status).toBe("active");
    expect(setRegionPayloads).toHaveLength(1);
    expect(setRegionPayloads[0].spawn).toBeDefined();
    expect(Number.isFinite(setRegionPayloads[0].spawn!.x)).toBe(true);
    expect(Number.isFinite(setRegionPayloads[0].spawn!.y)).toBe(true);

    // Duplicate fast/queued event: ignored while the transition is in flight.
    act(() => {
      gameBridge.emit(GAME_EVENTS.STORY_EXIT_ENTERED, {
        exitId: "exit-greenhaven-woods",
        label: "Jalan ke Whispering Woods",
        toRegionId: "whispering-woods",
        toEpisodeId: "ep-woods",
      });
    });
    expect(setRegionPayloads).toHaveLength(1);
    off();
  });

  it("ignores a stale exit event that does not name the current region's forward exit", () => {
    reset(false);
    render(<StoryModeScreen />);
    const setRegionPayloads: StorySetRegionPayload[] = [];
    const off = gameBridge.on(GAME_EVENTS.STORY_SET_REGION, (p) => setRegionPayloads.push(p));
    act(() => {
      gameBridge.emit(GAME_EVENTS.STORY_EXIT_ENTERED, {
        exitId: "exit-woods-river", // belongs to Whispering Woods, not Greenhaven
        label: "Jalan ke Silverstream",
        toRegionId: "silverstream-river",
        toEpisodeId: "ep-river",
      });
    });
    const state = useGameStore.getState().storyMode;
    expect(state.activeRegionId).toBe("greenhaven-village");
    expect(setRegionPayloads).toHaveLength(0);
    off();
  });

  it("cleans up listeners so a remounted screen transitions exactly once", () => {
    reset(true);
    const first = render(<StoryModeScreen />);
    first.unmount();
    render(<StoryModeScreen />);
    const setRegionPayloads: StorySetRegionPayload[] = [];
    const off = gameBridge.on(GAME_EVENTS.STORY_SET_REGION, (p) => setRegionPayloads.push(p));
    act(() => {
      gameBridge.emit(GAME_EVENTS.STORY_EXIT_ENTERED, {
        exitId: "exit-greenhaven-woods",
        label: "Jalan ke Whispering Woods",
        toRegionId: "whispering-woods",
        toEpisodeId: "ep-woods",
      });
    });
    expect(setRegionPayloads).toHaveLength(1);
    off();
  });
});
