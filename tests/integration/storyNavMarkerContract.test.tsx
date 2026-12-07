import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";

// Phaser cannot boot under jsdom; the nav contract only needs the React shell.
vi.mock("@/game/config/gameConfig", () => ({
  createGame: () => ({ destroy: vi.fn() }),
}));

import { StoryModeScreen } from "@/features/story-mode/StoryModeScreen";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";

type NavPayload = Parameters<Parameters<typeof gameBridge.on<"STORY_SET_NAV_TARGET">>[1]>[0];

const reset = (): void => {
  useAppStore.getState().resetSession();
  useGameStore.setState({ storyMode: createEmptyStoryModeState(), saveStatus: "idle" });
};

function withActiveQuest(): void {
  const base = createEmptyStoryModeState();
  useGameStore.setState({
    storyMode: {
      ...base,
      status: "in-progress",
      questProgress: { "mq-arrival": { status: "active", objectives: {} } },
    },
  });
}

describe("StoryModeScreen navigation contract", () => {
  beforeEach(reset);
  afterEach(cleanup);

  it("pushes the active objective target, then clears it when the objective ends", () => {
    const payloads: NavPayload[] = [];
    const off = gameBridge.on(GAME_EVENTS.STORY_SET_NAV_TARGET, (payload) => payloads.push(payload));

    withActiveQuest();
    render(<StoryModeScreen />);

    const active = payloads.filter((p): p is NonNullable<NavPayload> => Boolean(p && "targetId" in p));
    expect(active.length).toBeGreaterThan(0);
    expect(active[0]).toMatchObject({ targetId: "aruna", objectiveId: "talk-aruna", regionId: "greenhaven-village" });
    expect((active[0] as { revision: number }).revision).toBeGreaterThan(0);

    // Story Mode reset → no active objective → explicit clear emitted.
    act(() => {
      useGameStore.setState({ storyMode: createEmptyStoryModeState() });
    });
    expect(payloads.some((p) => p && "clear" in p && p.clear === true)).toBe(true);

    off();
  });

  it("advances the revision so an older target cannot overwrite a newer one", () => {
    const revisions: number[] = [];
    const off = gameBridge.on(GAME_EVENTS.STORY_SET_NAV_TARGET, (payload) => {
      if (payload && "revision" in payload && typeof payload.revision === "number") revisions.push(payload.revision);
    });

    withActiveQuest();
    render(<StoryModeScreen />);
    expect(revisions.length).toBeGreaterThan(0);
    // Strictly increasing → the scene can drop any out-of-order delivery.
    for (let i = 1; i < revisions.length; i += 1) {
      expect(revisions[i]).toBeGreaterThan(revisions[i - 1]);
    }

    off();
  });
});
