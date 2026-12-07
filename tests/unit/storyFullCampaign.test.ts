import { beforeEach, describe, expect, it } from "vitest";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { normalizeStoryModeState } from "@/services/storage/storyModeSave";
import { useGameStore } from "@/stores/gameStore";
import { getStoryDialogue } from "@/data/story-mode/dialogueDefinitions";
import {
  applyStoryEvent,
  chooseDialogueOption,
  enterDialogueNode,
  recordInteraction,
} from "@/features/story-mode/storyModeActions";
import type { DialogueChoice, DialogueNode } from "@/domain/story-mode/dialogueTypes";

/** Fresh-save regression through all six Story regions. */
function resetStore(): void {
  useGameStore.setState({ ...createDefaultDomainState(), saveStatus: "idle", lastSavedAt: null, hydrated: true });
}
function story() {
  return useGameStore.getState().storyMode;
}
function node(dialogueId: string, nodeId: string): DialogueNode {
  const found = getStoryDialogue(dialogueId)?.nodes.find((entry) => entry.id === nodeId);
  if (!found) throw new Error(`missing node ${dialogueId}/${nodeId}`);
  return found;
}
function choose(dialogueId: string, nodeId: string, choiceId: string): void {
  const found = node(dialogueId, nodeId).choices?.find((entry) => entry.id === choiceId);
  if (!found) throw new Error(`missing choice ${dialogueId}/${nodeId}/${choiceId}`);
  chooseDialogueOption(dialogueId, found as DialogueChoice);
}
function meetGuide(dialogueId: string, startNodeId: string, guideCharacterId: string): void {
  enterDialogueNode(dialogueId, node(dialogueId, startNodeId));
  recordInteraction({ characterId: guideCharacterId, objectId: guideCharacterId });
}
function inspect(dialogueId: string, nodeId: string, objectId: string): void {
  enterDialogueNode(dialogueId, node(dialogueId, nodeId));
  recordInteraction({ objectId });
}
function reach(targetId: string): void {
  applyStoryEvent({ questEvents: [{ type: "reach", targetId, eventKey: `reach:${targetId}` }] });
}

describe("Story Mode full campaign from fresh save", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStore();
  });

  it("persists all six region variants and rejects a changed committed choice after restore", () => {
    applyStoryEvent({ effects: [{ type: "set-flag", flag: "ep-prologue-started" }, { type: "start-quest", questId: "mq-arrival" }] });
    recordInteraction({ characterId: "aruna", objectId: "aruna" });
    inspect("dlg-clue-silt", "s1", "clue-river-silt");
    inspect("dlg-clue-foam", "f1", "clue-river-foam");
    recordInteraction({ characterId: "rangga", objectId: "rangga" });
    choose("dlg-rangga", "r-choice", "c-mobilize");
    meetGuide("dlg-nara", "n-start", "nara");
    inspect("dlg-woods-sick-tree", "w1", "woods-sick-tree");
    reach("woods-hidden-grove");
    meetGuide("dlg-sari", "s-start", "sari");
    inspect("dlg-river-sample-up", "ru1", "river-sample-upstream");
    inspect("dlg-river-sample-down", "rd1", "river-sample-downstream");
    choose("dlg-sari", "s-choice", "c-monitor");
    meetGuide("dlg-suri", "u-start", "suri");
    inspect("dlg-emberfield-sorting", "eb1", "emberfield-sorting-bin");
    choose("dlg-emberfield-sorting", "eb2", "c-compost");
    meetGuide("dlg-bayu", "b-start", "bayu");
    inspect("dlg-sunpeak-panel-site", "sp1", "sunpeak-panel-site");
    choose("dlg-sunpeak-panel-site", "sp2", "c-community");
    meetGuide("dlg-penjaga", "p-start", "penjaga");
    reach("sanctuary-heart");
    choose("dlg-penjaga", "p-choice", "c-cooperate");

    const saved = normalizeStoryModeState(JSON.parse(JSON.stringify(story())));
    expect(saved.regionStates).toEqual({
      "greenhaven-village": "community-mobilized",
      "whispering-woods": "corridor-restored",
      "silverstream-river": "citizen-monitoring",
      "emberfield-town": "compost-center",
      "sunpeak-highlands": "community-solar",
      "forgotten-sanctuary": "cooperation",
    });
    expect(saved.choices).toHaveLength(5);
    expect(saved.choices.find((record) => record.choiceId === "choice-greenhaven-plan")?.dialogueId).toBe("dlg-rangga");

    useGameStore.setState({ storyMode: saved });
    choose("dlg-rangga", "r-choice", "c-evidence");
    expect(story().choices.find((record) => record.choiceId === "choice-greenhaven-plan")?.optionId).toBe("plan-mobilize");
    expect(story().flags).not.toContain("plan-evidence");
  });
});
