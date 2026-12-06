import type { StoryCutsceneDefinition } from "@/domain/story-mode/worldTypes";

/**
 * Data-driven cutscenes. `story-event` steps carry effects that are applied
 * exactly once, including when the cutscene is skipped.
 */
export const STORY_CUTSCENES: StoryCutsceneDefinition[] = [
  {
    id: "cutscene-intro",
    title: "Kedatangan di Greenhaven",
    skippable: true,
    steps: [
      { type: "fade", durationMs: 400 },
      { type: "dialogue", dialogueId: "dlg-intro" },
      {
        type: "story-event",
        effects: [
          { type: "set-flag", flag: "ep-prologue-started" },
          { type: "start-quest", questId: "mq-arrival" },
        ],
      },
    ],
  },
  {
    id: "cutscene-finale",
    title: "Lembah yang Terlupakan",
    skippable: true,
    steps: [
      { type: "fade", durationMs: 500 },
      {
        type: "story-event",
        effects: [{ type: "set-flag", flag: "finale-reached" }],
      },
    ],
  },
];

export const STORY_CUTSCENE_MAP: ReadonlyMap<string, StoryCutsceneDefinition> = new Map(
  STORY_CUTSCENES.map((cutscene) => [cutscene.id, cutscene]),
);

export function getStoryCutscene(id: string): StoryCutsceneDefinition | undefined {
  return STORY_CUTSCENE_MAP.get(id);
}