import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";
import { useGameStore } from "@/stores/gameStore";
import { StoryAdventureBag } from "@/features/story-mode/StoryAdventureBag";

describe("Tas Petualang", () => {
  beforeEach(() => {
    useGameStore.setState({ ...createDefaultDomainState(), storyMode: createEmptyStoryModeState(), hydrated: true });
  });

  it("reads collectedItemIds without duplicating inventory data", () => {
    useGameStore.setState({
      storyMode: {
        ...createEmptyStoryModeState(),
        collectedItemIds: ["doc-greenhaven-notice", "relic-old-compass"],
      },
    });
    const { rerender } = render(<StoryAdventureBag open onClose={vi.fn()} onOpenDocument={vi.fn()} />);
    expect(screen.getByText("Pengumuman Desa Lama")).toBeInTheDocument();
    expect(screen.getByText("Kompas Tua")).toBeInTheDocument();

    rerender(<StoryAdventureBag open={false} onClose={vi.fn()} onOpenDocument={vi.fn()} />);
    expect(useGameStore.getState().storyMode.collectedItemIds).toEqual(["doc-greenhaven-notice", "relic-old-compass"]);
  });

  it("reopens saved document from inventory", () => {
    const openDocument = vi.fn();
    useGameStore.setState({
      storyMode: { ...createEmptyStoryModeState(), collectedItemIds: ["doc-greenhaven-notice"] },
    });
    render(<StoryAdventureBag open onClose={vi.fn()} onOpenDocument={openDocument} />);
    fireEvent.click(screen.getByText("Pengumuman Desa Lama"));
    fireEvent.click(screen.getByRole("button", { name: "Baca dokumen" }));
    expect(openDocument).toHaveBeenCalledWith("doc-greenhaven-notice");
  });

  it("shows observed wildlife under Satwa dan Temuan", () => {
    useGameStore.setState({
      storyMode: {
        ...createEmptyStoryModeState(),
        discoveredLocationIds: ["wildlife:greenhaven-butterfly", "balai-desa"],
      },
    });
    render(<StoryAdventureBag open onClose={vi.fn()} onOpenDocument={vi.fn()} />);
    fireEvent.click(screen.getByRole("tab", { name: "Satwa dan Temuan" }));
    expect(screen.getByText("Kupu-kupu Kebun")).toBeInTheDocument();
    expect(screen.getByText("balai desa")).toBeInTheDocument();
  });
});
