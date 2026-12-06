import { beforeEach, describe, expect, it } from "vitest";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { useGameStore } from "@/stores/gameStore";
import { getStoryDialogue, STORY_DIALOGUES } from "@/data/story-mode/dialogueDefinitions";
import { STORY_QUESTS } from "@/data/story-mode/questDefinitions";
import { STORY_REGION_MAPS } from "@/data/story-mode/regionMaps";
import { STORY_COLLECTIBLES } from "@/data/story-mode/collectibleDefinitions";
import { getAvailableChoices, resolveNextNode, resolveStartNode } from "@/engine/story-mode/dialogueEngine";
import { validateStoryContent } from "@/data/story-mode/storyContentRegistry";
import {
  applyStoryEvent,
  chooseDialogueOption,
  enterDialogueNode,
  recordInteraction,
} from "@/features/story-mode/storyModeActions";

function resetStore(): void {
  useGameStore.setState({
    ...createDefaultDomainState(),
    saveStatus: "idle",
    lastSavedAt: null,
    hydrated: true,
  });
}

function state() {
  return useGameStore.getState().storyMode;
}

function node(dialogueId: string, nodeId: string) {
  const definition = getStoryDialogue(dialogueId);
  const found = definition?.nodes.find((entry) => entry.id === nodeId);
  if (!found) throw new Error(`missing node ${dialogueId}/${nodeId}`);
  return found;
}

/** Simulates inspecting a clue object: fires its dialogue node then the interact. */
function inspect(dialogueId: string, nodeId: string, objectId: string): void {
  enterDialogueNode(dialogueId, node(dialogueId, nodeId));
  recordInteraction({ objectId });
}

describe("Story Mode dialogue flow (progression wiring)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStore();
  });

  it("completes the prologue main chain through talk, interact, and choice", () => {
    applyStoryEvent({
      effects: [
        { type: "set-flag", flag: "ep-prologue-started" },
        { type: "start-quest", questId: "mq-arrival" },
      ],
    });
    expect(state().questProgress["mq-arrival"]?.status).toBe("active");

    // mq-arrival: talk Aruna, inspect silt, inspect foam.
    recordInteraction({ characterId: "aruna", objectId: "aruna" });
    inspect("dlg-clue-silt", "s1", "clue-river-silt");
    inspect("dlg-clue-foam", "f1", "clue-river-foam");

    expect(state().questProgress["mq-arrival"]?.status).toBe("completed");
    expect(state().flags).toContain("prologue-clues-gathered");
    // onCompleteEffects started the follow-up quest.
    expect(state().questProgress["mq-greenhaven-plan"]?.status).toBe("active");

    // mq-greenhaven-plan: talk Rangga, then choose the cooperative plan.
    recordInteraction({ characterId: "rangga", objectId: "rangga" });
    const mobilize = node("dlg-rangga", "r-choice").choices?.find((c) => c.id === "c-mobilize");
    expect(mobilize).toBeDefined();
    chooseDialogueOption("dlg-rangga", mobilize as never);

    expect(state().questProgress["mq-greenhaven-plan"]?.status).toBe("completed");
    expect(state().flags).toContain("prologue-complete");
    expect(state().unlockedRegionIds).toContain("whispering-woods");
    expect(state().completedEpisodeIds).toContain("ep-prologue");
    // Choice was recorded with the authored choice id, not the option node id.
    expect(state().choices.some((c) => c.choiceId === "choice-greenhaven-plan" && c.optionId === "plan-mobilize")).toBe(true);
  });

  it("records interactions idempotently without double-advancing", () => {
    applyStoryEvent({ effects: [{ type: "start-quest", questId: "mq-arrival" }] });
    recordInteraction({ characterId: "aruna", objectId: "aruna" });
    recordInteraction({ characterId: "aruna", objectId: "aruna" });
    const talkObjective = state().questProgress["mq-arrival"]?.objectives["talk-aruna"];
    expect(talkObjective).toBe(1);
  });

  it("reach objectives complete from discovery zones", () => {
    applyStoryEvent({
      effects: [
        { type: "set-flag", flag: "prologue-complete" },
        { type: "start-quest", questId: "mq-woods" },
      ],
    });
    recordInteraction({ characterId: "nara", objectId: "nara" });
    inspect("dlg-woods-sick-tree", "w1", "woods-sick-tree");
    // Scene discovers the hidden grove zone -> React fires the reach event.
    applyStoryEvent({ questEvents: [{ type: "reach", targetId: "woods-hidden-grove", eventKey: "reach:woods-hidden-grove" }] });

    expect(state().questProgress["mq-woods"]?.status).toBe("completed");
    expect(state().unlockedRegionIds).toContain("silverstream-river");
  });

  it("dialogue entry branches resolve to the conditional node", () => {
    const definition = getStoryDialogue("dlg-rangga");
    if (!definition) throw new Error("missing dlg-rangga");

    // Without evidence, the "gather first" branch is shown.
    const waiting = resolveStartNode(definition, state());
    expect(waiting?.id).toBe("r-start");
    expect(resolveNextNode(definition, waiting!, state())?.id).toBe("r-wait");

    // With evidence gathered, advancing reaches the ready node and its choices.
    applyStoryEvent({ effects: [{ type: "set-flag", flag: "prologue-clues-gathered" }] });
    const ready = resolveNextNode(definition, waiting!, state());
    expect(ready?.id).toBe("r-ready");
    const choiceNode = resolveNextNode(definition, ready!, state());
    expect(choiceNode?.id).toBe("r-choice");
    expect(getAvailableChoices(choiceNode!, state()).map((c) => c.id)).toContain("c-mobilize");
  });

  it("every authored quest objective has a reachable content target", () => {
    const choiceIds = new Set<string>();
    for (const dialogue of STORY_DIALOGUES) {
      for (const entry of dialogue.nodes) {
        for (const choice of entry.choices ?? []) {
          for (const effect of choice.effects ?? []) {
            if (effect.type === "record-choice") choiceIds.add(effect.choiceId);
          }
        }
      }
    }
    const characterIds = new Set(STORY_REGION_MAPS.flatMap((map) => map.interactables.map((i) => i.characterId).filter(Boolean)));
    const interactableIds = new Set(STORY_REGION_MAPS.flatMap((map) => map.interactables.map((i) => i.id)));
    const collectibleIds = new Set(STORY_COLLECTIBLES.map((c) => c.id));
    const zoneIds = new Set(STORY_REGION_MAPS.flatMap((map) => map.discoveryZones.map((z) => z.id)));

    for (const quest of STORY_QUESTS) {
      for (const objective of quest.objectives) {
        const target = objective.targetId;
        if (objective.type === "choice") {
          expect(choiceIds.has(target), `choice ${target} (quest ${quest.id}) has no authored choice effect`).toBe(true);
        } else if (objective.type === "talk") {
          expect(characterIds.has(target), `talk target ${target} is not a placed character`).toBe(true);
        } else if (objective.type === "interact") {
          expect(interactableIds.has(target), `interact target ${target} is not a placed interactable`).toBe(true);
        } else if (objective.type === "collect") {
          expect(collectibleIds.has(target), `collect target ${target} is not a collectible`).toBe(true);
        } else {
          expect(zoneIds.has(target), `${objective.type} target ${target} is not a discovery zone`).toBe(true);
        }
      }
    }
    expect(validateStoryContent()).toEqual([]);
  });
});
