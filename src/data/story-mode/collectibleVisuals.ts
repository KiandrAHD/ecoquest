/**
 * Physical collectible models, keyed by the existing collectible ids.
 *
 * The scene draws the model at the collectible's interactable anchor and skips
 * it entirely when `collectedItemIds` already contains the id, so a collected
 * item never reappears after a region re-entry or a reload. Kinds are consumed
 * by `storyCollectibleArt.ts`.
 */
export type StoryCollectibleVisualKind =
  | "notice"
  | "compass"
  | "moss"
  | "well-memory"
  | "logbook"
  | "river-gauge"
  | "seed"
  | "plan"
  | "stone";

export interface StoryCollectibleVisual {
  kind: StoryCollectibleVisualKind;
  /** Physical model scale (visual only). */
  scale?: number;
  /** Glow tint used by the pickup animation. */
  glow: number;
}

export const STORY_COLLECTIBLE_VISUAL: Readonly<Record<string, StoryCollectibleVisual>> = {
  "doc-greenhaven-notice": { kind: "notice", glow: 0xfdf3c4 },
  "relic-old-compass": { kind: "compass", glow: 0xe5bc50 },
  "nature-moss-sample": { kind: "moss", glow: 0x9bc46a },
  "memory-fragment-well": { kind: "well-memory", glow: 0xbfe0ff },
  "document-woods-logbook": { kind: "logbook", glow: 0xfdf3c4 },
  "relic-river-gauge": { kind: "river-gauge", glow: 0x93e0e8 },
  "nature-emberfield-seed": { kind: "seed", glow: 0xc7e08a },
  "document-sunpeak-plan": { kind: "plan", glow: 0xd7c4ff },
  "memory-sanctuary-stone": { kind: "stone", glow: 0xbfe0ff },
};

export function collectibleVisual(itemId: string): StoryCollectibleVisual | undefined {
  return STORY_COLLECTIBLE_VISUAL[itemId];
}
