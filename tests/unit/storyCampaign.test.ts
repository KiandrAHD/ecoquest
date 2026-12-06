import { beforeEach, describe, expect, it } from "vitest";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { useGameStore } from "@/stores/gameStore";
import { getStoryDialogue } from "@/data/story-mode/dialogueDefinitions";
import { STORY_ENDING_MAP } from "@/data/story-mode/endingDefinitions";
import {
  applyStoryEvent,
  chooseDialogueOption,
  enterDialogueNode,
  evaluateAndRecordEnding,
  recordInteraction,
} from "@/features/story-mode/storyModeActions";
import type { DialogueChoice, DialogueNode } from "@/domain/story-mode/dialogueTypes";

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

function choice(dialogueId: string, nodeId: string, choiceId: string): DialogueChoice {
  const found = node(dialogueId, nodeId).choices?.find((entry) => entry.id === choiceId);
  if (!found) throw new Error(`missing choice ${dialogueId}/${nodeId}/${choiceId}`);
  return found;
}

/** Starts a chapter: applies the guide NPC's dialogue start-node effects. */
function meetGuide(dialogueId: string, startNodeId: string, guideCharacterId: string, guideObjectId: string): void {
  enterDialogueNode(dialogueId, node(dialogueId, startNodeId));
  recordInteraction({ characterId: guideCharacterId, objectId: guideObjectId });
}

function inspect(dialogueId: string, nodeId: string, objectId: string): void {
  enterDialogueNode(dialogueId, node(dialogueId, nodeId));
  recordInteraction({ objectId });
}

function choose(dialogueId: string, nodeId: string, choiceId: string): void {
  chooseDialogueOption(dialogueId, choice(dialogueId, nodeId, choiceId));
}

function reach(zoneId: string): void {
  applyStoryEvent({ questEvents: [{ type: "reach", targetId: zoneId, eventKey: `reach:${zoneId}` }] });
}

describe("Story Mode full campaign", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStore();
  });

  it("completes all six chapters and earns the cooperation ending", () => {
    // Chapter 1 — Greenhaven.
    applyStoryEvent({
      effects: [
        { type: "set-flag", flag: "ep-prologue-started" },
        { type: "start-quest", questId: "mq-arrival" },
      ],
    });
    recordInteraction({ characterId: "aruna", objectId: "aruna" });
    inspect("dlg-clue-silt", "s1", "clue-river-silt");
    inspect("dlg-clue-foam", "f1", "clue-river-foam");
    recordInteraction({ characterId: "rangga", objectId: "rangga" });
    choose("dlg-rangga", "r-choice", "c-mobilize");
    expect(story().flags).toContain("prologue-complete");

    // Chapter 2 — Whispering Woods.
    meetGuide("dlg-nara", "n-start", "nara", "nara");
    inspect("dlg-woods-sick-tree", "w1", "woods-sick-tree");
    reach("woods-hidden-grove");
    expect(story().flags).toContain("woods-complete");

    // Chapter 3 — Silverstream River.
    meetGuide("dlg-sari", "s-start", "sari", "sari");
    inspect("dlg-river-sample-up", "ru1", "river-sample-upstream");
    inspect("dlg-river-sample-down", "rd1", "river-sample-downstream");
    choose("dlg-sari", "s-choice", "c-monitor");
    expect(story().flags).toContain("river-complete");

    // Chapter 4 — Emberfield.
    meetGuide("dlg-suri", "u-start", "suri", "suri");
    inspect("dlg-emberfield-sorting", "eb1", "emberfield-sorting-bin");
    choose("dlg-emberfield-sorting", "eb2", "c-compost");
    expect(story().flags).toContain("emberfield-complete");

    // Chapter 5 — Sunpeak.
    meetGuide("dlg-bayu", "b-start", "bayu", "bayu");
    inspect("dlg-sunpeak-panel-site", "sp1", "sunpeak-panel-site");
    choose("dlg-sunpeak-panel-site", "sp2", "c-community");
    expect(story().flags).toContain("sunpeak-complete");

    // Chapter 6 — Finale.
    meetGuide("dlg-penjaga", "p-start", "penjaga", "penjaga");
    reach("sanctuary-heart");
    choose("dlg-penjaga", "p-choice", "c-cooperate");
    expect(story().flags).toContain("campaign-ready-to-end");

    // Ending commitment.
    const endingId = evaluateAndRecordEnding();
    expect(endingId).toBe("ending-a-new-beginning");
    expect(STORY_ENDING_MAP.get(endingId)).toBeDefined();
    expect(story().status).toBe("completed");
    expect(story().endingId).toBe("ending-a-new-beginning");
    expect(story().completedQuestIds).toEqual(
      expect.arrayContaining(["mq-arrival", "mq-greenhaven-plan", "mq-woods", "mq-river", "mq-emberfield", "mq-sunpeak", "mq-finale"]),
    );
  });

  it("records a fragile-balance ending when cooperation is refused", () => {
    // Fast-forward: satisfy every prerequisite flag directly, then refuse cooperation.
    applyStoryEvent({
      effects: [
        { type: "set-flag", flag: "prologue-complete" },
        { type: "set-flag", flag: "woods-complete" },
        { type: "set-flag", flag: "river-complete" },
        { type: "set-flag", flag: "emberfield-complete" },
        { type: "set-flag", flag: "sunpeak-complete" },
        { type: "start-quest", questId: "mq-finale" },
      ],
    });
    reach("sanctuary-heart");
    recordInteraction({ characterId: "penjaga", objectId: "penjaga" });
    choose("dlg-penjaga", "p-choice", "c-single");

    const endingId = evaluateAndRecordEnding();
    expect(endingId).toBe("ending-a-fragile-balance");
  });
});
