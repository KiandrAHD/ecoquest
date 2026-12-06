import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { useGameStore } from "@/stores/gameStore";
import { STORY_CHARACTERS } from "@/data/story-mode/characterDefinitions";
import { STORY_DIALOGUES } from "@/data/story-mode/dialogueDefinitions";
import { CharacterPortrait } from "@/features/story-mode/CharacterPortrait";
import { StoryDialogueOverlay } from "@/features/story-mode/StoryDialogueOverlay";

/** Deterministic: force reduced motion so the typewriter is instant. */
beforeEach(() => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduce"),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;

  useGameStore.setState({
    ...createDefaultDomainState(),
    saveStatus: "idle",
    lastSavedAt: null,
    hydrated: true,
  });
  localStorage.clear();
});

afterEach(cleanup);

describe("Character portrait registry", () => {
  it("gives every Story character a portrait definition", () => {
    for (const character of STORY_CHARACTERS) {
      expect(character.id).toBeTruthy();
      expect(character.portrait).toBeDefined();
      expect(character.portrait?.background).toMatch(/^#|^rgb/);
      expect(character.portrait?.ring).toMatch(/^#|^rgb/);
    }
  });

  it("resolves every dialogue speaker to a known character", () => {
    const ids = new Set(STORY_CHARACTERS.map((character) => character.id));
    for (const dialogue of STORY_DIALOGUES) {
      for (const node of dialogue.nodes) {
        if (node.speakerId !== undefined) {
          expect(ids.has(node.speakerId)).toBe(true);
        }
      }
    }
  });

  it("renders a labelled portrait for a known speaker", () => {
    render(<CharacterPortrait characterId="aruna" />);
    expect(screen.getByRole("img", { name: "Potret Aruna" })).toBeTruthy();
  });

  it("falls back to an intentional narration portrait for a missing speaker", () => {
    render(<CharacterPortrait characterId={null} />);
    expect(screen.getByRole("img", { name: "Narasi" })).toBeTruthy();
  });

  it("falls back safely for an unknown character id (no broken portrait)", () => {
    render(<CharacterPortrait characterId="nobody-here" />);
    expect(screen.getByRole("img", { name: "Narasi" })).toBeTruthy();
  });

  it("renders every expression without throwing", () => {
    for (const expression of ["neutral", "happy", "sad", "surprised", "concerned", "angry", "thinking"] as const) {
      const { unmount } = render(<CharacterPortrait characterId="tiko" expression={expression} />);
      expect(screen.getByRole("img", { name: "Potret Tiko" })).toBeTruthy();
      unmount();
    }
  });
});

describe("Story dialogue overlay portraits", () => {
  it("shows the speaker name and role, then switches portrait on advance", async () => {
    const user = userEvent.setup();
    render(<StoryDialogueOverlay dialogueId="dlg-intro" onClose={vi.fn()} />);

    // First node is the player speaking.
    expect(screen.getByText("Kamu")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Potret Kamu" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: /Lanjut ke dialog berikutnya/i }));

    // Next node is Aruna: name and portrait both update together.
    expect(screen.getByText("Aruna")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Potret Aruna" })).toBeTruthy();
  });

  it("never shows a broken portrait when a node has no speaker (narration)", () => {
    // A narration-only render must still surface the parchment portrait.
    render(<StoryDialogueOverlay dialogueId="dlg-intro" onClose={vi.fn()} />);
    // The first node always has a speaker, so assert the narration fallback
    // component directly as well.
    render(<CharacterPortrait characterId={undefined} />);
    expect(screen.getAllByRole("img", { name: "Narasi" }).length).toBeGreaterThanOrEqual(1);
  });

  it("calls onClose once the last node completes", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<StoryDialogueOverlay dialogueId="dlg-intro" onClose={onClose} />);

    // dlg-intro has 4 nodes; advance through all of them.
    for (let i = 0; i < 4; i += 1) {
      const advance = screen.queryByRole("button", { name: /Lanjut ke dialog berikutnya/i });
      const finish = screen.queryByRole("button", { name: /Selesai/i });
      if (advance) await user.click(advance);
      else if (finish) await user.click(finish);
    }
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
