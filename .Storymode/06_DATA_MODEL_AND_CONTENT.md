# 06 — Data Model and Content Definitions

## 1. Identifier policy

Use namespaced Story Mode identifiers. Do not reuse Mission Mode IDs.

Suggested branded string types:

```ts
type StoryEpisodeId = string;
type StoryRegionId = string;
type StoryCharacterId = string;
type StoryQuestId = string;
type StoryCollectibleId = string;
type StoryDialogueId = string;
type StoryCutsceneId = string;
type StoryChoiceId = string;
```

If the codebase uses branded IDs, follow its convention.

## 2. Story Mode state

Conceptual model:

```ts
type StoryModeStatus = "not-started" | "in-progress" | "completed";

interface StoryModeState {
  status: StoryModeStatus;
  activeEpisodeId: StoryEpisodeId | null;
  activeRegionId: StoryRegionId | null;
  unlockedEpisodeIds: StoryEpisodeId[];
  completedEpisodeIds: StoryEpisodeId[];
  unlockedRegionIds: StoryRegionId[];
  discoveredLocationIds: string[];
  activeQuestIds: StoryQuestId[];
  completedQuestIds: StoryQuestId[];
  collectedItemIds: StoryCollectibleId[];
  flags: string[];
  choices: StoryChoiceRecord[];
  relationships: Record<StoryCharacterId, number>;
  regionStates: Record<StoryRegionId, string>;
  checkpoint: StoryCheckpoint | null;
  endingId: string | null;
}
```

This is a conceptual baseline. Use normalized maps/sets if that better matches repository conventions and serialization requirements.

## 3. Checkpoint

```ts
interface StoryCheckpoint {
  id: string;
  episodeId: StoryEpisodeId;
  regionId: StoryRegionId;
  playerPosition: {
    x: number;
    y: number;
    facing: "up" | "down" | "left" | "right";
  };
  savedAt: string;
}
```

Validate checkpoint coordinates and references before restoring. If invalid, fall back to a safe region spawn rather than crashing.

## 4. Quest definitions

```ts
type StoryQuestType = "main" | "side" | "discovery";
type StoryQuestStatus = "locked" | "available" | "active" | "completed";

interface StoryQuestDefinition {
  id: StoryQuestId;
  episodeId: StoryEpisodeId;
  regionId?: StoryRegionId;
  type: StoryQuestType;
  title: string;
  description: string;
  objectives: StoryQuestObjective[];
  prerequisites?: StoryCondition[];
  rewards?: StoryReward[];
  repeatable?: boolean;
}

interface StoryQuestObjective {
  id: string;
  type: "talk" | "interact" | "collect" | "discover" | "reach" | "choice";
  targetId: string;
  description: string;
  requiredCount?: number;
}
```

## 5. Condition and effect definitions

Use discriminated unions, not arbitrary executable code in JSON/content.

```ts
type StoryCondition =
  | { type: "flag-is-set"; flag: string }
  | { type: "flag-is-not-set"; flag: string }
  | { type: "quest-status-is"; questId: StoryQuestId; status: StoryQuestStatus }
  | { type: "item-is-collected"; itemId: StoryCollectibleId }
  | { type: "region-is-unlocked"; regionId: StoryRegionId }
  | { type: "choice-was-selected"; choiceId: StoryChoiceId; optionId: string };

type StoryEffect =
  | { type: "set-flag"; flag: string }
  | { type: "remove-flag"; flag: string }
  | { type: "start-quest"; questId: StoryQuestId }
  | { type: "complete-quest"; questId: StoryQuestId }
  | { type: "unlock-region"; regionId: StoryRegionId }
  | { type: "add-collectible"; itemId: StoryCollectibleId }
  | { type: "record-choice"; choiceId: StoryChoiceId; optionId: string };
```

Extend only when a real content requirement exists. Every new type needs validation and tests.

## 6. Dialogue definitions

```ts
interface DialogueDefinition {
  id: StoryDialogueId;
  startNodeId: string;
  repeatable: boolean;
  nodes: DialogueNode[];
}

interface DialogueNode {
  id: string;
  speakerId?: StoryCharacterId;
  text: string;
  nextNodeId?: string;
  conditions?: StoryCondition[];
  effects?: StoryEffect[];
  choices?: DialogueChoice[];
}

interface DialogueChoice {
  id: string;
  label: string;
  nextNodeId: string;
  conditions?: StoryCondition[];
  effects?: StoryEffect[];
}
```

## 7. Collectible definitions

```ts
interface StoryCollectibleDefinition {
  id: StoryCollectibleId;
  name: string;
  description: string;
  category: "document" | "relic" | "nature" | "memory";
  regionId: StoryRegionId;
  journalEntry?: string;
  conditions?: StoryCondition[];
}
```

## 8. Ending definitions

```ts
interface EndingRule {
  id: string;
  priority: number;
  requiredFlags?: string[];
  forbiddenFlags?: string[];
  requiredQuestIds?: StoryQuestId[];
  requiredChoiceOptions?: Array<{
    choiceId: StoryChoiceId;
    optionId: string;
  }>;
}
```

Specify a deterministic tie-breaker: highest priority first, then stable lexical ID, then explicit fallback. Document the selected rule in a debug trace.

## 9. Validation

At build/test time, validate:
- Duplicate IDs.
- Missing region, character, quest, item, dialogue, and node references.
- Invalid start node.
- Invalid next node.
- Unreachable dialogue nodes where unintended.
- Impossible quest prerequisites.
- Unknown condition/effect types.
- Ending rules with contradictory requirements.
- Region transitions to unknown regions.

Invalid content should fail tests or produce a clear development error. Do not silently ignore authoring mistakes.
