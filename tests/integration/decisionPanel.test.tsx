import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DecisionPanel } from "@/features/decisions/DecisionPanel";
import { GameplayStage } from "@/features/game-ui/GameplayStage";
import { VirtualController } from "@/features/game-ui/VirtualController";
import { registerStage, syncFullscreenState } from "@/features/game-ui/fullscreenStage";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";

const RIVER = MISSION_DEFINITIONS[0];
const DECISION = RIVER.decisions[0];

function resetStores(): void {
  useAppStore.getState().resetSession();
  useGameStore.setState({ ...createDefaultDomainState(), saveStatus: "idle", lastSavedAt: null, hydrated: true });
  localStorage.clear();
  registerStage(null);
}

function openDecisionPanel(): void {
  act(() => {
    useAppStore.getState().selectMission("save-our-river");
    useAppStore.getState().openPanel("decision");
  });
}

function completeRequiredObjectives(): void {
  const state = useGameStore.getState();
  const progress = state.progression.missions["save-our-river"];
  const objectives = Object.fromEntries(RIVER.objectives.map((objective) => [objective.id, "completed" as const]));
  useGameStore.setState({
    progression: { missions: { ...state.progression.missions, "save-our-river": { ...progress, status: "in-progress", objectives } } },
  });
}

beforeEach(() => {
  resetStores();
});

afterEach(() => {
  cleanup();
  resetStores();
  Object.defineProperty(document, "fullscreenElement", { configurable: true, value: null });
});

describe("DecisionPanel rendering", () => {
  it("renders live city indicators and the data-driven catalog", () => {
    openDecisionPanel();
    render(<DecisionPanel />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Rencanakan masa depan kota")).toBeInTheDocument();
    expect(screen.getByText(String(DECISION.title))).toBeInTheDocument();
    expect(screen.getByText("Kualitas Air")).toBeInTheDocument();
    expect(screen.getByText("Ekonomi Sirkular")).toBeInTheDocument();
  });

  it("disables a decision whose required objectives are incomplete", () => {
    openDecisionPanel();
    render(<DecisionPanel />);
    expect(screen.getAllByRole("button", { name: /lihat detail/i })[0]).toBeDisabled();
    expect(screen.getAllByText(/Tujuan belum lengkap/i).length).toBeGreaterThan(0);
  });
});

describe("DecisionPanel fullscreen portal", () => {
  it("portals the dialog inside the fullscreen gameplay stage", () => {
    const { container } = render(
      <GameplayStage label="stage">
        <DecisionPanel />
      </GameplayStage>,
    );
    const stage = container.querySelector('[data-testid="gameplay-stage"]') as HTMLElement;
    registerStage(stage);
    Object.defineProperty(document, "fullscreenElement", { configurable: true, value: stage });
    act(() => syncFullscreenState());
    openDecisionPanel();
    const dialog = screen.getByRole("dialog");
    expect(stage.contains(dialog)).toBe(true);
  });
});

describe("DecisionPanel workflow", () => {
  it("previews, confirms, applies, and shows the impact result", async () => {
    completeRequiredObjectives();
    const user = userEvent.setup();
    openDecisionPanel();
    render(<DecisionPanel />);

    await user.click(screen.getAllByRole("button", { name: /lihat detail/i })[0]);
    expect(screen.getByText(/SESUDAH/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Konfirmasi keputusan/i }));
    await user.click(screen.getByRole("button", { name: /Ya, terapkan/i }));

    expect(screen.getByText(/Dampak keputusan/i)).toBeInTheDocument();
    expect(useGameStore.getState().decisionHistory).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: /Kembali ke gameplay/i }));
    expect(useAppStore.getState().activePanel).toBeNull();
  });

  it("closing the confirmation does not apply the decision", async () => {
    completeRequiredObjectives();
    const user = userEvent.setup();
    const coins = useGameStore.getState().player.ecoCoins;
    openDecisionPanel();
    render(<DecisionPanel />);

    await user.click(screen.getAllByRole("button", { name: /lihat detail/i })[0]);
    await user.click(screen.getByRole("button", { name: /Konfirmasi keputusan/i }));
    await user.click(screen.getByRole("button", { name: /Batal/i }));

    expect(useGameStore.getState().decisionHistory).toHaveLength(0);
    expect(useGameStore.getState().player.ecoCoins).toBe(coins);
  });
});

describe("DecisionPanel fullscreen behavior", () => {
  it("pauses gameplay, locks scroll, and resumes on close", () => {
    const onPause = vi.fn();
    const onResume = vi.fn();
    const offPause = gameBridge.on(GAME_EVENTS.PAUSE_GAME, onPause);
    const offResume = gameBridge.on(GAME_EVENTS.RESUME_GAME, onResume);
    const { unmount } = render(<DecisionPanel />);
    openDecisionPanel();

    expect(useAppStore.getState().isPaused).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");
    expect(onPause).toHaveBeenCalled();

    act(() => useAppStore.getState().closePanel());
    expect(useAppStore.getState().isPaused).toBe(false);
    expect(document.body.style.overflow).not.toBe("hidden");
    expect(onResume).toHaveBeenCalled();
    unmount();
    offPause();
    offResume();
  });

  it("stays paused on close when gameplay was already paused", () => {
    render(<DecisionPanel />);
    act(() => useAppStore.getState().setPaused(true));
    openDecisionPanel();
    act(() => useAppStore.getState().closePanel());
    expect(useAppStore.getState().isPaused).toBe(true);
  });
});

describe("VirtualController disabling", () => {
  it("ignores pointer input while disabled", () => {
    const received: Array<Record<string, boolean>> = [];
    const off = gameBridge.on(GAME_EVENTS.PLAYER_INPUT, (payload) => received.push(payload as unknown as Record<string, boolean>));
    render(<VirtualController disabled />);
    fireEvent.pointerDown(screen.getByRole("button", { name: /Bergerak ke atas/i }), { pointerId: 1 });
    expect(received).toHaveLength(0);
    off();
  });
});