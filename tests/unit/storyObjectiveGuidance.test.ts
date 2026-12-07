import { describe, expect, it } from "vitest";
import { STORY_QUESTS } from "@/data/story-mode/questDefinitions";
import { STORY_OBJECTIVE_GUIDANCE, getStoryObjectiveGuidance } from "@/data/story-mode/objectiveGuidance";
import { STORY_REGION_MAPS, getStoryRegionMap } from "@/data/story-mode/regionMaps";
import { forwardExitForRegion, getStoryRegionProgression } from "@/data/story-mode/regionProgression";
import { createEmptyStoryModeState, type StoryModeState } from "@/domain/story-mode/storyTypes";
import type { StoryQuestDefinition, StoryQuestObjective } from "@/domain/story-mode/questTypes";
import { evaluateStoryConditions } from "@/engine/story-mode/storyConditionEvaluator";
import {
  resolveObjectiveTarget,
  planStoryRoute,
  selectStoryObjective,
} from "@/features/story-mode/storyNavigation";
import { resolveObjectiveWorldTarget } from "@/features/story-mode/storyGuidance";

function spawnPoint(regionId: string) {
  const map = getStoryRegionMap(regionId)!;
  return {
    map,
    point: {
      x: map.spawn.tileX * map.tileSize + map.tileSize / 2,
      y: map.spawn.tileY * map.tileSize + map.tileSize / 2,
    },
  };
}

function expectedGuidanceType(objective: StoryQuestObjective) {
  switch (objective.type) {
    case "talk":
      return "npc";
    case "interact":
      return "interactable";
    case "collect":
      return "collectible";
    case "discover":
    case "reach":
      return "location";
    case "choice":
      return "choice";
  }
}

function allObjectives(): Array<{ quest: StoryQuestDefinition; objective: StoryQuestObjective }> {
  return STORY_QUESTS.flatMap((quest) => quest.objectives.map((objective) => ({ quest, objective })));
}

describe("Story objective guidance registry", () => {
  it("covers every quest objective, with no stale guidance entries", () => {
    const objectiveIds = new Set(allObjectives().map(({ objective }) => objective.id));
    for (const { objective } of allObjectives()) {
      expect(getStoryObjectiveGuidance(objective.id), `missing guidance for ${objective.id}`).toBeDefined();
    }
    for (const guidance of STORY_OBJECTIVE_GUIDANCE) {
      expect(objectiveIds.has(guidance.objectiveId), `stale guidance ${guidance.objectiveId}`).toBe(true);
    }
  });

  it("defines actionable Indonesian instruction, hint, and arrival copy", () => {
    for (const guidance of STORY_OBJECTIVE_GUIDANCE) {
      expect(guidance.title.trim().length).toBeGreaterThan(0);
      expect(guidance.instruction.trim().length).toBeGreaterThan(20);
      expect(guidance.hint.trim().length).toBeGreaterThan(20);
      expect(guidance.arrivalInstruction?.trim().length).toBeGreaterThan(0);
      expect(guidance.instruction).not.toBe("Jelajahi area ini.");
    }
  });

  it("records the correct guidance target type for every objective", () => {
    for (const { quest, objective } of allObjectives()) {
      const guidance = getStoryObjectiveGuidance(objective.id)!;
      expect(guidance.targetType, `${quest.id}/${objective.id}`).toBe(expectedGuidanceType(objective));
      if (objective.type === "choice") {
        expect(guidance.talkToTargetId, `${quest.id}/${objective.id}`).toBeTruthy();
      } else {
        expect(guidance.talkToTargetId, `${quest.id}/${objective.id}`).toBeUndefined();
      }
    }
  });

  it("defines completion feedback for key main-quest beats", () => {
    for (const quest of STORY_QUESTS.filter((item) => item.type === "main")) {
      const guidance = quest.objectives.map((objective) => getStoryObjectiveGuidance(objective.id)!);
      expect(guidance.some((entry) => Boolean(entry.completionFeedback)), quest.id).toBe(true);
    }
  });
});

describe("objective-to-target mapping", () => {
  it("resolves every physical objective inside its owning region", () => {
    const empty = createEmptyStoryModeState();
    for (const { quest, objective } of allObjectives()) {
      if (!quest.regionId) continue;
      const { map } = spawnPoint(quest.regionId);
      const target = resolveObjectiveTarget(objective, { map, state: empty });
      if (objective.type === "choice") {
        // Dialogue-only steps intentionally have no direct world entity.
        expect(target, `${quest.id}/${objective.id}`).toBeNull();
        continue;
      }
      expect(target, `${quest.id}/${objective.id} -> ${objective.targetId}`).not.toBeNull();
      expect(target!.x).toBeGreaterThanOrEqual(0);
      expect(target!.x).toBeLessThanOrEqual(map.cols * map.tileSize);
      expect(target!.y).toBeGreaterThanOrEqual(0);
      expect(target!.y).toBeLessThanOrEqual(map.rows * map.tileSize);
    }
  });

  it("resolves collect objectives through their collectible id", () => {
    const empty = createEmptyStoryModeState();
    const cases = [
      ["greenhaven-village", { id: "collect-compass", type: "collect", targetId: "relic-old-compass", description: "x" }],
      ["whispering-woods", { id: "collect-logbook", type: "collect", targetId: "document-woods-logbook", description: "x" }],
      ["silverstream-river", { id: "collect-gauge", type: "collect", targetId: "relic-river-gauge", description: "x" }],
      ["emberfield-town", { id: "collect-seed", type: "collect", targetId: "nature-emberfield-seed", description: "x" }],
      ["sunpeak-highlands", { id: "collect-plan", type: "collect", targetId: "document-sunpeak-plan", description: "x" }],
      ["forgotten-sanctuary", { id: "collect-stone", type: "collect", targetId: "memory-sanctuary-stone", description: "x" }],
    ] as const;
    for (const [regionId, objective] of cases) {
      const map = getStoryRegionMap(regionId)!;
      const target = resolveObjectiveTarget(objective as StoryQuestObjective, { map, state: empty });
      expect(target, objective.id).not.toBeNull();
      expect(target!.id).toContain("collect-");
    }
  });

  it("does not route to a collectible that is already in the journal", () => {
    const map = getStoryRegionMap("greenhaven-village")!;
    const state: StoryModeState = {
      ...createEmptyStoryModeState(),
      collectedItemIds: ["relic-old-compass"],
    };
    expect(
      resolveObjectiveTarget(
        { id: "collect-compass", type: "collect", targetId: "relic-old-compass", description: "x" },
        { map, state },
      ),
    ).toBeNull();
  });

  it("points dialogue/choice objectives at a real conversation target", () => {
    const empty = createEmptyStoryModeState();
    for (const { quest, objective } of allObjectives().filter((item) => item.objective.type === "choice")) {
      const map = getStoryRegionMap(quest.regionId!)!;
      const target = resolveObjectiveWorldTarget(objective, map, empty);
      expect(target, `${quest.id}/${objective.id}`).not.toBeNull();
    }
  });

  it("plans a walkable route from spawn to every physical objective", () => {
    const empty = createEmptyStoryModeState();
    for (const { quest, objective } of allObjectives()) {
      if (!quest.regionId) continue;
      const { map, point } = spawnPoint(quest.regionId);
      const target = resolveObjectiveWorldTarget(objective, map, empty);
      expect(target, `${quest.id}/${objective.id}`).not.toBeNull();
      const route = planStoryRoute({ map, player: point, objective, target });
      expect(route.state, `${quest.id}/${objective.id}`).not.toBe("unreachable");
      expect(route.state, `${quest.id}/${objective.id}`).not.toBe("missing-target");
      expect(["path", "arrived"]).toContain(route.state);
    }
  });

  it("never leaves a completed objective as the navigation target", () => {
    const base = createEmptyStoryModeState();
    const firstDone: StoryModeState = {
      ...base,
      questProgress: { "mq-arrival": { status: "active", objectives: { "talk-aruna": 1 } } },
    };
    const next = selectStoryObjective(firstDone);
    expect(next?.objectiveId).toBe("clue-silt");
    expect(next?.targetId).toBe("clue-river-silt");

    const allDone: StoryModeState = {
      ...base,
      questProgress: {
        "mq-arrival": { status: "completed", objectives: { "talk-aruna": 1, "clue-silt": 1, "clue-foam": 1 } },
      },
    };
    expect(selectStoryObjective(allDone)).toBeNull();
  });
});

describe("six-region transition mapping", () => {
  it("keeps the canonical campaign chain intact", () => {
    const sequence = STORY_REGION_MAPS.map((map) => map.regionId);
    expect(sequence).toEqual([
      "greenhaven-village",
      "whispering-woods",
      "silverstream-river",
      "emberfield-town",
      "sunpeak-highlands",
      "forgotten-sanctuary",
    ]);
  });

  it("defines completion, destination, reason, and a reachable forward exit for each transition", () => {
    for (const map of STORY_REGION_MAPS.slice(0, -1)) {
      const progression = getStoryRegionProgression(map.regionId)!;
      const exit = forwardExitForRegion(map.regionId, map)!;
      expect(progression.completionText.trim().length).toBeGreaterThan(0);
      expect(progression.nextRegionName?.trim().length).toBeGreaterThan(0);
      expect(progression.nextRegionReason?.trim().length).toBeGreaterThan(0);
      expect(progression.nextRegionId).toBe(exit.toRegionId);
      expect(exit.requires?.length).toBeGreaterThan(0);

      const { point } = spawnPoint(map.regionId);
      const route = planStoryRoute({
        map,
        player: point,
        objective: { id: `transition-${exit.id}`, type: "reach", targetId: exit.id, description: exit.label },
        target: { id: exit.id, label: exit.label, x: exit.x, y: exit.y },
      });
      expect(["path", "arrived"]).toContain(route.state);
    }
  });

  it("does not expose a forward exit before its prerequisites hold", () => {
    const empty = createEmptyStoryModeState();
    for (const map of STORY_REGION_MAPS.slice(0, -1)) {
      const exit = forwardExitForRegion(map.regionId, map)!;
      expect(evaluateStoryConditions(empty, exit.requires), exit.id).toBe(false);
    }
  });

  it("terminates the campaign at the sanctuary with no forward exit", () => {
    const map = getStoryRegionMap("forgotten-sanctuary")!;
    expect(forwardExitForRegion(map.regionId, map)).toBeUndefined();
    expect(getStoryRegionProgression(map.regionId)?.nextRegionName).toBeUndefined();
  });
});
