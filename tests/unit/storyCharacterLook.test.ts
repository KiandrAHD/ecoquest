import { describe, expect, it } from "vitest";
import { STORY_CHARACTERS } from "@/data/story-mode/characterDefinitions";
import { lookForCharacter } from "@/game/scenes/story/storyCharacterLook";

/**
 * Regression: a signed right-shift turned ids whose 32-bit hash has bit 31 set
 * (e.g. "penjaga") into a negative array index, so `look.hair` / `look.hairStyle`
 * became `undefined`. `CharacterPortrait` then called `undefined.toString(16)`
 * and the whole Story Mode tree white-screened on the Forgotten Sanctuary.
 */
describe("storyCharacterLook determinism", () => {
  it("produces defined numeric look fields for every authored character", () => {
    const numericKeys = ["skin", "skinShade", "hair", "shirt", "shirtShade", "pants", "accent"] as const;
    for (const character of STORY_CHARACTERS) {
      const look = lookForCharacter(character.id, character.accent);
      for (const key of numericKeys) {
        expect(Number.isFinite(look[key]), `${character.id}.${key}`).toBe(true);
      }
      expect(look.hairStyle.length, `${character.id}.hairStyle`).toBeGreaterThan(0);
    }
  });

  it("never indexes a negative array slot for high-bit hashes", () => {
    // "penjaga" is the id that previously white-screened the finale.
    const look = lookForCharacter("penjaga", "#5a8b5a");
    expect(look.hair).toBeGreaterThanOrEqual(0);
    expect(["short", "long", "bun", "cap", "hat", "bald"]).toContain(look.hairStyle);
  });

  it("is deterministic for the same id + accent", () => {
    expect(lookForCharacter("penjaga", "#5a8b5a")).toEqual(lookForCharacter("penjaga", "#5a8b5a"));
  });
});
