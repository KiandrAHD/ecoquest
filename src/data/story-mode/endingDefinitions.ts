import type { StoryEndingDefinition, StoryEndingRule } from "@/domain/story-mode/endingTypes";

export const STORY_ENDINGS: StoryEndingDefinition[] = [
  {
    id: "ending-a-new-beginning",
    title: "Awal yang Baru",
    titleId: "Awal yang Baru",
    summary:
      "Komunitas Verdantia bekerja sama, berbagi data, dan memulai pemulihan yang nyata. Perubahan terasa lambat, tetapi bertahan karena dijaga bersama.",
    accent: "#3f7a52",
  },
  {
    id: "ending-a-fragile-balance",
    title: "Keseimbangan yang Rapuh",
    titleId: "Keseimbangan yang Rapuh",
    summary:
      "Sebagian masalah teratasi, tetapi belum semua komunitas berbagi beban. Kemajuan bergantung pada beberapa orang saja.",
    accent: "#c58b3a",
  },
  {
    id: "ending-the-last-echo",
    title: "Gema Terakhir",
    titleId: "Gema Terakhir",
    summary:
      "Kesempatan yang terlewat membuat Verdantia bergerak tanpa arah bersama. Pelajaran tetap ada, tetapi pemulihan harus dimulai ulang.",
    accent: "#8a5a4a",
  },
];

export const STORY_ENDING_MAP: ReadonlyMap<string, StoryEndingDefinition> = new Map(
  STORY_ENDINGS.map((ending) => [ending.id, ending]),
);

export function getStoryEnding(id: string): StoryEndingDefinition | undefined {
  return STORY_ENDING_MAP.get(id);
}

/**
 * Deterministic ending rules. Higher priority is evaluated first; the lexical
 * rule id breaks ties; the single `isFallback` rule resolves unmatched states.
 */
export const STORY_ENDING_RULES: StoryEndingRule[] = [
  {
    id: "rule-new-beginning",
    endingId: "ending-a-new-beginning",
    priority: 30,
    requiredFlags: [
      "prologue-complete",
      "woods-complete",
      "river-complete",
      "emberfield-complete",
      "sunpeak-complete",
      "sanctuary-cooperation",
    ],
    requiredQuestIds: ["mq-finale"],
    minTotalRelationship: 2,
  },
  {
    id: "rule-fragile-balance",
    endingId: "ending-a-fragile-balance",
    priority: 20,
    requiredFlags: ["sunpeak-complete"],
    forbiddenFlags: ["sanctuary-cooperation"],
  },
  {
    id: "rule-last-echo",
    endingId: "ending-the-last-echo",
    priority: 10,
    isFallback: true,
  },
];
