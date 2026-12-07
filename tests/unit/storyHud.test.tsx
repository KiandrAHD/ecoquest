import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { StoryHud, STORY_HINT_QUESTION } from "@/features/story-mode/StoryHud";
import { StoryMinimap } from "@/features/story-mode/StoryMinimap";
import { getStoryRegionMap } from "@/data/story-mode/regionMaps";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import type { StoryActiveObjective } from "@/features/story-mode/storyNavigation";

const map = getStoryRegionMap("greenhaven-village")!;

const objective: StoryActiveObjective = {
  questId: "mq-arrival",
  questTitle: "Suara dari Sungai Kecil",
  questType: "main",
  objectiveId: "talk-aruna",
  description: "Bicara dengan Aruna di balai desa",
  current: 0,
  required: 1,
  targetId: "aruna",
  targetType: "talk",
};

function renderHud() {
  return render(
    <StoryHud
      map={map}
      regionName="Greenhaven Village"
      objective={objective}
      instruction="Pergilah ke balai desa dan temui Aruna."
      hint="Temui Aruna. Ikuti tanda tujuan, lalu tekan E untuk berbicara."
      statusLine="Aruna — 18 m · timur"
      target={{ x: 20 * 32, y: 14 * 32, label: "Aruna" }}
      player={{ x: 100, y: 100, facing: "down" }}
      onJournal={() => {}}
      onPause={() => {}}
      paused={false}
    />,
  );
}

describe("StoryHud", () => {
  it("shows quest, objective, progress, target, location", () => {
    renderHud();
    expect(screen.getByText(/Suara dari Sungai Kecil/)).toBeInTheDocument();
    expect(screen.getByText(/Bicara dengan Aruna/)).toBeInTheDocument();
    expect(screen.getByText(/0 \/ 1/)).toBeInTheDocument();
    expect(screen.getByText(/Greenhaven Village/)).toBeDefined();
  });

  it("hint button reveals actionable instruction", () => {
    renderHud();
    fireEvent.click(screen.getByRole("button", { name: STORY_HINT_QUESTION }));
    expect(screen.getByText(/Temui Aruna/)).toBeInTheDocument();
  });

  it("collapses quest details", () => {
    renderHud();
    fireEvent.click(screen.getByLabelText(/Ringkas panel misi/));
    expect(screen.queryByText(/Bicara dengan Aruna di balai desa/)).not.toBeInTheDocument();
  });

  it("shows the actionable arrival message", () => {
    render(
      <StoryHud
        map={map}
        regionName="Greenhaven Village"
        objective={objective}
        instruction="instruction"
        hint="hint"
        statusLine="Aruna — sudah dekat"
        target={{ x: 640, y: 448, label: "Aruna" }}
        player={{ x: 100, y: 100, facing: "down" }}
        arrivalMessage="Kamu sudah dekat Aruna. Tekan E untuk berbicara."
        onJournal={() => {}}
        onPause={() => {}}
        paused={false}
      />,
    );
    expect(screen.getByText(/Kamu sudah dekat Aruna\. Tekan E untuk berbicara\./)).toBeInTheDocument();
  });

  it("shows region completion and the next destination instead of a stale objective", () => {
    render(
      <StoryHud
        map={map}
        regionName="Greenhaven Village"
        objective={objective}
        instruction="instruction"
        hint="hint"
        statusLine="Jalan ke Whispering Woods — 10 m · timur"
        target={{ x: 1248, y: 512, label: "Jalan ke Whispering Woods" }}
        player={{ x: 100, y: 100, facing: "down" }}
        regionTransition={{
          regionName: "Greenhaven Village",
          completionText: "Kamu sudah mengumpulkan bukti dan merancang langkah pertama warga.",
          nextRegionName: "Whispering Woods",
          nextRegionReason: "Bukti di hilir menunjukkan masalah tidak berhenti di desa.",
          exitLabel: "Jalan ke Whispering Woods",
          direction: "ke timur",
        }}
        onJournal={() => {}}
        onPause={() => {}}
        paused={false}
      />,
    );
    expect(screen.getByText(/KAWASAN SELESAI/)).toBeInTheDocument();
    expect(screen.getAllByText(/Whispering Woods/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Bukti di hilir menunjukkan/)).toBeInTheDocument();
    expect(screen.getByText(/Ikuti garis emas ke timur menuju Jalan ke Whispering Woods/)).toBeInTheDocument();
    expect(screen.queryByText(/Bicara dengan Aruna di balai desa/)).not.toBeInTheDocument();
  });
});

describe("StoryMinimap objective marker", () => {
  it("draws the yellow objective marker only while a target exists", () => {
    const { rerender } = render(<StoryMinimap map={map} target={{ x: 640, y: 448, label: "Aruna" }} />);
    expect(screen.getByLabelText("Tujuan Aruna")).toBeInTheDocument();

    // Objective completed → no active target → marker must disappear.
    rerender(<StoryMinimap map={map} target={null} />);
    expect(screen.queryByLabelText(/Tujuan/)).not.toBeInTheDocument();
    // The player marker stays independent of the objective marker.
    expect(screen.getByLabelText("Posisi pemain")).toBeInTheDocument();
  });
});

describe("StoryMinimap", () => {
  it("renders region and subscribes with cleanup", () => {
    const { unmount } = render(<StoryMinimap map={map} target={{ x: 640, y: 448, label: "Aruna" }} />);
    expect(screen.getByLabelText(/Minimap/)).toBeInTheDocument();
    // Emitting after unmount must not throw (listener removed).
    unmount();
    expect(() =>
      gameBridge.emit(GAME_EVENTS.STORY_PLAYER_MOVED, { x: 10, y: 10, facing: "down", tileX: 0, tileY: 0 }),
    ).not.toThrow();
  });
});
