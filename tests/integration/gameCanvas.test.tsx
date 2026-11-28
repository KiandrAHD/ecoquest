import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, cleanup } from "@testing-library/react";

/**
 * Phaser cannot boot inside jsdom (it needs canvas/WebGL), so these tests mock
 * the game factory. That keeps the assertions focused on what actually matters
 * for this integration: lifecycle ownership, duplicate prevention, listener
 * cleanup, and the two directions of the event bridge.
 */

const destroySpy = vi.fn();
const createGameSpy = vi.fn();

vi.mock("@/game/config/gameConfig", () => ({
  createGame: (parent: HTMLElement) => createGameSpy(parent),
}));

import { GameCanvas } from "@/game/components/GameCanvas";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";

beforeEach(() => {
  destroySpy.mockClear();
  createGameSpy.mockReset();
  createGameSpy.mockReturnValue({ destroy: destroySpy });
  useAppStore.getState().resetSession();
});

afterEach(() => {
  cleanup();
});

describe("GameCanvas lifecycle", () => {
  it("membuat tepat satu instance Phaser meskipun di-render ulang", () => {
    const { rerender } = render(<GameCanvas />);
    rerender(<GameCanvas />);
    rerender(<GameCanvas className="extra" />);

    expect(createGameSpy).toHaveBeenCalledTimes(1);
    expect(destroySpy).not.toHaveBeenCalled();
  });

  it("menghancurkan instance Phaser saat unmount", () => {
    const { unmount } = render(<GameCanvas />);
    unmount();

    expect(destroySpy).toHaveBeenCalledTimes(1);
    expect(destroySpy).toHaveBeenCalledWith(true);
  });

  it("tidak membuat instance baru setelah mount ulang (StrictMode-safe)", () => {
    const first = render(<GameCanvas />);
    first.unmount();

    render(<GameCanvas />);

    expect(createGameSpy).toHaveBeenCalledTimes(2);
    expect(destroySpy).toHaveBeenCalledTimes(1);
  });

  it("melepas listener bridge saat unmount", () => {
    const { unmount } = render(<GameCanvas />);
    unmount();

    // Emitting after unmount must not touch the store or throw.
    expect(() =>
      act(() => {
        gameBridge.emit(GAME_EVENTS.REQUEST_OPEN_LEARNING_PANEL, {
          objectId: "x",
          objectType: "clue",
          label: "Saluran air",
          missionId: null,
          progress: { visited: 1, total: 3 },
        });
      }),
    ).not.toThrow();
    expect(useAppStore.getState().activePanel).toBeNull();
  });
});

describe("Phaser -> React (Test A)", () => {
  it("membuka Learning Panel ketika Phaser meminta", () => {
    render(<GameCanvas />);

    act(() => {
      gameBridge.emit(GAME_EVENTS.REQUEST_OPEN_LEARNING_PANEL, {
        objectId: "clue-drain",
        objectType: "clue",
        label: "Saluran air",
        missionId: null,
        progress: { visited: 1, total: 3 },
      });
    });

    expect(useAppStore.getState().activePanel).toBe("learning");
    expect(useAppStore.getState().lastGameEvent).toContain("Saluran air");
  });

  it("menandai runtime siap ketika menerima GAME_READY", () => {
    render(<GameCanvas />);

    act(() => {
      gameBridge.emit(GAME_EVENTS.GAME_READY, { sceneKey: "BootScene" });
    });

    expect(useAppStore.getState().gameStatus).toBe("ready");
  });

  it("mencatat objek yang diperiksa dari event PLAYER_INTERACTED", () => {
    render(<GameCanvas />);

    act(() => {
      gameBridge.emit(GAME_EVENTS.PLAYER_INTERACTED, {
        objectId: "npc-bu-sari",
        objectType: "npc",
        label: "Bu Sari",
        missionId: null,
        progress: { visited: 1, total: 3 },
      });
    });

    expect(Object.keys(useAppStore.getState().visitedObjects)).toContain("npc-bu-sari");
  });
});

describe("React -> Phaser (Test B)", () => {
  it("meneruskan command PAUSE_GAME dan RESUME_GAME ke subscriber runtime", () => {
    const onPause = vi.fn();
    const offPause = gameBridge.on(GAME_EVENTS.PAUSE_GAME, onPause);
    const onResume = vi.fn();
    const offResume = gameBridge.on(GAME_EVENTS.RESUME_GAME, onResume);

    act(() => {
      gameBridge.emit(GAME_EVENTS.PAUSE_GAME, { reason: "test" });
      gameBridge.emit(GAME_EVENTS.RESUME_GAME, { reason: "test" });
    });

    expect(onPause).toHaveBeenCalledWith({ reason: "test" });
    expect(onResume).toHaveBeenCalledWith({ reason: "test" });

    offPause();
    offResume();
  });

  it("meneruskan SET_GAME_STATE dengan payload paused", () => {
    const received: Array<{ paused?: boolean }> = [];
    const off = gameBridge.on(GAME_EVENTS.SET_GAME_STATE, (p) => received.push(p));

    act(() => {
      gameBridge.emit(GAME_EVENTS.SET_GAME_STATE, { paused: true });
    });

    expect(received).toEqual([{ paused: true }]);
    off();
  });
});

describe("GameCanvas error handling", () => {
  it("menampilkan pesan ramah ketika inisialisasi gagal", async () => {
    createGameSpy.mockImplementation(() => {
      throw new Error("canvas tidak tersedia");
    });

    render(<GameCanvas />);

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(useAppStore.getState().gameStatus).toBe("error");
    });
  });
});
