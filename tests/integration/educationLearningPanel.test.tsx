import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LearningPanel } from "@/features/learning/LearningPanel";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";

function resetStores(): void {
  localStorage.clear();
  useAppStore.getState().resetSession();
  useGameStore.setState({ ...createDefaultDomainState(), saveStatus: "idle", lastSavedAt: null, hydrated: true });
  const state = useGameStore.getState();
  useGameStore.setState({
    progression: {
      missions: {
        ...state.progression.missions,
        "clean-water-lessons": { ...state.progression.missions["clean-water-lessons"], status: "in-progress" },
      },
    },
  });
}

beforeEach(resetStores);
afterEach(() => {
  cleanup();
  resetStores();
});

describe("Mission 03 LearningPanel", () => {
  it("event hotspot kelas membuka materi Mission 03 dan menyelesaikan objective", async () => {
    const user = userEvent.setup();
    act(() => {
      useGameStore.getState().recordDiscovery("education-classroom");
      useAppStore.getState().setLearningObjectId("education-classroom");
      useAppStore.getState().openPanel("learning");
    });

    render(<LearningPanel />);

    expect(screen.getByText("PANEL BELAJAR · MISI 03")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Kelas Hijau dan Pendidikan Lingkungan" })).toBeInTheDocument();
    expect(screen.queryByText("Air bersih dan pengolahan limbah")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Saya Mengerti" }));

    const state = useGameStore.getState();
    expect(state.learning.completedIds).toContain("edu-awareness");
    expect(state.progression.missions["clean-water-lessons"].objectives["education-classroom"]).toBe("completed");
    expect(useAppStore.getState().activePanel).toBeNull();
  });

  it("lab memakai materi Mission 03 kedua", () => {
    act(() => {
      useAppStore.getState().setLearningObjectId("education-lab");
      useAppStore.getState().openPanel("learning");
    });
    render(<LearningPanel />);

    expect(screen.getByText("PANEL BELAJAR · MISI 03")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Memantau Kualitas Air" })).toBeInTheDocument();
  });
});
