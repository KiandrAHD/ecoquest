import { describe, expect, it } from "vitest";
import { lookForCharacter } from "@/game/scenes/story/storyCharacterLook";
import { getStoryCharacter } from "@/data/story-mode/characterDefinitions";

const CAMPAIGN_BLUE = 0x2f7ad0;
const LIGHT_SKIN = 0xf3c9a3;

describe("protagonist visual identity", () => {
  it("player has authored light skin + campaign blue shirt", () => {
    const look = lookForCharacter("player", getStoryCharacter("player")!.accent);
    expect(look.skin).toBe(LIGHT_SKIN);
    expect(look.shirt).toBe(CAMPAIGN_BLUE);
    expect(look.pants).toBe(0x2f4a63);
  });

  it("repeated rendering is deterministic", () => {
    const a = lookForCharacter("player", "#3f7a52");
    const b = lookForCharacter("player", "#ff0000");
    expect({ ...a, accent: undefined }).toEqual({ ...b, accent: undefined });
  });

  it("NPCs keep their own accent shirts", () => {
    const aruna = lookForCharacter("aruna", getStoryCharacter("aruna")!.accent);
    const rangga = lookForCharacter("rangga", getStoryCharacter("rangga")!.accent);
    expect(aruna.shirt).not.toBe(CAMPAIGN_BLUE);
    expect(rangga.shirt).not.toBe(CAMPAIGN_BLUE);
    expect(aruna.shirt).toBe(0xe0a33e);
  });
});
