import { STORY_CHARACTERS } from "./characterDefinitions";
import { STORY_COLLECTIBLES } from "./collectibleDefinitions";
import { STORY_DIALOGUES } from "./dialogueDefinitions";
import { STORY_ENDING_RULES, STORY_ENDINGS } from "./endingDefinitions";
import { STORY_EPISODES, STORY_REGIONS } from "./regionDefinitions";
import { STORY_REGION_MAPS } from "./regionMaps";
import { STORY_QUESTS } from "./questDefinitions";
import { STORY_CUTSCENES } from "./cutsceneDefinitions";
import { STORY_WILDLIFE } from "./wildlifeDefinitions";
import { STORY_OBJECTIVE_GUIDANCE, getStoryObjectiveGuidance } from "./objectiveGuidance";

/**
 * Central Story Mode content registry plus a startup validator. Validation
 * errors are explicit; they never silently degrade. Call
 * {@link validateStoryContent} in tests and in development startup.
 */
export const storyContent = {
  characters: STORY_CHARACTERS,
  collectibles: STORY_COLLECTIBLES,
  dialogues: STORY_DIALOGUES,
  quests: STORY_QUESTS,
  regions: STORY_REGIONS,
  regionMaps: STORY_REGION_MAPS,
  episodes: STORY_EPISODES,
  endings: STORY_ENDINGS,
  endingRules: STORY_ENDING_RULES,
  cutscenes: STORY_CUTSCENES,
  wildlife: STORY_WILDLIFE,
} as const;

function findDuplicates(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) dupes.add(id);
    seen.add(id);
  }
  return [...dupes];
}

/**
 * Validates every cross-reference in Story Mode content. Returns an array of
 * human-readable problems; an empty array means valid content.
 */
export function validateStoryContent(): string[] {
  const problems: string[] = [];

  const characterIds = new Set(STORY_CHARACTERS.map((c) => c.id));
  const collectibleIds = new Set(STORY_COLLECTIBLES.map((c) => c.id));
  const regionIds = new Set(STORY_REGIONS.map((r) => r.id));
  const episodeIds = new Set(STORY_EPISODES.map((e) => e.id));
  const dialogueIds = new Set(STORY_DIALOGUES.map((d) => d.id));
  const questIds = new Set(STORY_QUESTS.map((q) => q.id));
  const endingIds = new Set(STORY_ENDINGS.map((e) => e.id));
  const mapRegionIds = new Set(STORY_REGION_MAPS.map((m) => m.regionId));

  const pushDupes = (label: string, ids: readonly string[]): void => {
    for (const id of findDuplicates(ids)) problems.push(`duplicate ${label} id: ${id}`);
  };
  pushDupes("character", STORY_CHARACTERS.map((c) => c.id));
  pushDupes("collectible", STORY_COLLECTIBLES.map((c) => c.id));
  pushDupes("region", STORY_REGIONS.map((r) => r.id));
  pushDupes("episode", STORY_EPISODES.map((e) => e.id));
  pushDupes("dialogue", STORY_DIALOGUES.map((d) => d.id));
  pushDupes("quest", STORY_QUESTS.map((q) => q.id));
  pushDupes("objective guidance", STORY_OBJECTIVE_GUIDANCE.map((g) => g.objectiveId));
  pushDupes("ending", STORY_ENDINGS.map((e) => e.id));
  pushDupes("region map", STORY_REGION_MAPS.map((m) => m.regionId));

  // Regions referenced by characters, collectibles, episodes, maps.
  for (const character of STORY_CHARACTERS) {
    if (!regionIds.has(character.regionId)) problems.push(`character ${character.id} references unknown region ${character.regionId}`);
  }
  for (const collectible of STORY_COLLECTIBLES) {
    if (!regionIds.has(collectible.regionId)) problems.push(`collectible ${collectible.id} references unknown region ${collectible.regionId}`);
  }
  const wildlifeIds = new Set<string>();
  for (const wildlife of STORY_WILDLIFE) {
    if (wildlifeIds.has(wildlife.id)) problems.push(`duplicate wildlife id: ${wildlife.id}`);
    wildlifeIds.add(wildlife.id);
    if (!regionIds.has(wildlife.regionId)) problems.push(`wildlife ${wildlife.id} references unknown region ${wildlife.regionId}`);
    if (!mapRegionIds.has(wildlife.regionId)) problems.push(`wildlife ${wildlife.id} region has no map`);
    if (!Number.isFinite(wildlife.x) || !Number.isFinite(wildlife.y) || !Number.isFinite(wildlife.seed)) problems.push(`wildlife ${wildlife.id} has invalid coordinates or seed`);
  }
  for (const episode of STORY_EPISODES) {
    for (const regionId of episode.regionIds) {
      if (!regionIds.has(regionId)) problems.push(`episode ${episode.id} references unknown region ${regionId}`);
    }
  }
  for (const region of STORY_REGIONS) {
    if (!mapRegionIds.has(region.id)) problems.push(`region ${region.id} has no map`);
  }

  // Only one fallback ending rule.
  const fallbacks = STORY_ENDING_RULES.filter((rule) => rule.isFallback);
  if (fallbacks.length !== 1) problems.push(`expected exactly one fallback ending rule, found ${fallbacks.length}`);

  // Quest references.
  for (const quest of STORY_QUESTS) {
    for (const objective of quest.objectives) {
      if (!getStoryObjectiveGuidance(objective.id)) {
        problems.push(`quest ${quest.id} objective ${objective.id} has no guidance`);
      }
    }
    if (!episodeIds.has(quest.episodeId)) problems.push(`quest ${quest.id} references unknown episode ${quest.episodeId}`);
    if (quest.regionId && !regionIds.has(quest.regionId)) problems.push(`quest ${quest.id} references unknown region ${quest.regionId}`);
    for (const effect of quest.onCompleteEffects ?? []) {
      if (effect.type === "start-quest" && !questIds.has(effect.questId)) problems.push(`quest ${quest.id} effect references unknown quest ${effect.questId}`);
      if (effect.type === "complete-quest" && !questIds.has(effect.questId)) problems.push(`quest ${quest.id} effect references unknown quest ${effect.questId}`);
      if (effect.type === "unlock-region" && !regionIds.has(effect.regionId)) problems.push(`quest ${quest.id} effect references unknown region ${effect.regionId}`);
      if (effect.type === "add-collectible" && !collectibleIds.has(effect.itemId)) problems.push(`quest ${quest.id} effect references unknown collectible ${effect.itemId}`);
    }
  }

  // Ending rules reference known content.
  for (const rule of STORY_ENDING_RULES) {
    if (!endingIds.has(rule.endingId)) problems.push(`ending rule ${rule.id} references unknown ending ${rule.endingId}`);
    for (const questId of rule.requiredQuestIds ?? []) {
      if (!questIds.has(questId)) problems.push(`ending rule ${rule.id} references unknown quest ${questId}`);
    }
  }

  // Dialogue references: speakers, nodes, effects, and choice targets.
  for (const dialogue of STORY_DIALOGUES) {
    const nodeIds = new Set(dialogue.nodes.map((node) => node.id));
    if (!nodeIds.has(dialogue.startNodeId)) problems.push(`dialogue ${dialogue.id} start node ${dialogue.startNodeId} missing`);
    for (const node of dialogue.nodes) {
      if (node.speakerId && !characterIds.has(node.speakerId)) problems.push(`dialogue ${dialogue.id} node ${node.id} references unknown speaker ${node.speakerId}`);
      if (node.nextNodeId && !nodeIds.has(node.nextNodeId)) problems.push(`dialogue ${dialogue.id} node ${node.id} next node ${node.nextNodeId} missing`);
      for (const choice of node.choices ?? []) {
        if (!nodeIds.has(choice.nextNodeId)) problems.push(`dialogue ${dialogue.id} choice ${choice.id} next node ${choice.nextNodeId} missing`);
      }
      const effects = [...(node.effects ?? [])];
      for (const choice of node.choices ?? []) effects.push(...(choice.effects ?? []));
      for (const effect of effects) {
        if (effect.type === "start-quest" && !questIds.has(effect.questId)) problems.push(`dialogue ${dialogue.id} references unknown quest ${effect.questId}`);
        if (effect.type === "complete-quest" && !questIds.has(effect.questId)) problems.push(`dialogue ${dialogue.id} references unknown quest ${effect.questId}`);
        if (effect.type === "unlock-region" && !regionIds.has(effect.regionId)) problems.push(`dialogue ${dialogue.id} references unknown region ${effect.regionId}`);
        if (effect.type === "add-collectible" && !collectibleIds.has(effect.itemId)) problems.push(`dialogue ${dialogue.id} references unknown collectible ${effect.itemId}`);
        if (effect.type === "change-relationship" && !characterIds.has(effect.characterId)) problems.push(`dialogue ${dialogue.id} references unknown character ${effect.characterId}`);
      }
    }
  }

  // Region maps: interactables and exits.
  for (const map of STORY_REGION_MAPS) {
    if (!episodeIds.has(map.episodeId)) problems.push(`region map ${map.regionId} references unknown episode ${map.episodeId}`);
    for (const interactable of map.interactables) {
      if (interactable.dialogueId && !dialogueIds.has(interactable.dialogueId)) problems.push(`region ${map.regionId} interactable ${interactable.id} references unknown dialogue ${interactable.dialogueId}`);
      if (interactable.characterId && !characterIds.has(interactable.characterId)) problems.push(`region ${map.regionId} interactable ${interactable.id} references unknown character ${interactable.characterId}`);
      if (interactable.collectibleId && !collectibleIds.has(interactable.collectibleId)) problems.push(`region ${map.regionId} interactable ${interactable.id} references unknown collectible ${interactable.collectibleId}`);
    }
    for (const exit of map.exits) {
      if (!mapRegionIds.has(exit.toRegionId)) problems.push(`region ${map.regionId} exit ${exit.id} targets unknown region ${exit.toRegionId}`);
      if (!episodeIds.has(exit.toEpisodeId)) problems.push(`region ${map.regionId} exit ${exit.id} targets unknown episode ${exit.toEpisodeId}`);
    }
  }

  return problems;
}
