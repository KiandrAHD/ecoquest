# 04 — Gameplay Systems Specification

## 1. System boundaries

Gameplay systems should be independent of React presentation and should not depend on Mission Mode domain types. Phaser handles real-time world interaction; domain engines validate story rules and progression; React presents menus, dialogue, journal, and HUD.

## 2. Top-down movement

Responsibilities:
- Read normalized directional input.
- Apply movement with consistent speed in all directions.
- Resolve tilemap and object collision.
- Update facing direction.
- Emit movement state only when needed.
- Respect control locks during dialogue, cutscenes, pause, and transitions.

Acceptance:
- Diagonal movement is not faster than cardinal movement.
- Player cannot pass through blocking geometry.
- Movement stops immediately when controls are locked.
- Releasing input does not leave the player moving.
- Scene shutdown removes input listeners.

## 3. Interaction system

Each interactable should define:
- Stable ID.
- Type.
- World position and interaction radius.
- Optional facing requirement.
- Conditions.
- Interaction action or event.
- Optional one-time/repeatable behavior.

The system must:
- Find eligible targets near the player.
- Select one target deterministically.
- Display the target prompt.
- Revalidate target and conditions when interaction is triggered.
- Prevent duplicate interaction while an interaction is active.

## 4. Dialogue engine

Dialogue must be content-driven.

Conceptual model:

```ts
type DialogueId = string;
type DialogueNodeId = string;

interface DialogueDefinition {
  id: DialogueId;
  startNodeId: DialogueNodeId;
  nodes: DialogueNode[];
}

interface DialogueNode {
  id: DialogueNodeId;
  speakerId?: string;
  text: string;
  nextNodeId?: DialogueNodeId;
  choices?: DialogueChoice[];
  conditions?: StoryCondition[];
  effects?: StoryEffect[];
}

interface DialogueChoice {
  id: string;
  label: string;
  nextNodeId: DialogueNodeId;
  conditions?: StoryCondition[];
  effects?: StoryEffect[];
}
```

Requirements:
- Validate all node references.
- Validate all speaker references.
- Prevent selecting a choice twice.
- Hide choices whose conditions are false.
- Define behavior when no choice is available.
- Support one-time and repeatable conversations.
- Do not advance if the dialogue is already closed.
- Persist effects at safe transition points.

## 5. Story conditions and effects

Use a small, explicit condition/effect vocabulary. Avoid arbitrary JavaScript expressions in content files.

Example conditions:
- `flag-is-set`
- `flag-is-not-set`
- `quest-status-is`
- `item-is-collected`
- `region-is-unlocked`
- `relationship-at-least`
- `choice-was-selected`

Example effects:
- `set-flag`
- `remove-flag`
- `start-quest`
- `complete-quest`
- `unlock-region`
- `add-collectible`
- `change-relationship`
- `record-choice`
- `update-region-state`

Validate effect parameters and reject unknown effect types safely.

## 6. Quest engine

Quest definition data should be static; player quest status should be persisted separately.

Objective types:
- `talk`
- `interact`
- `collect`
- `discover`
- `reach`
- `choice`

An objective should include a stable target ID and optional required count. The engine should accept verified domain events and update quest progress idempotently.

Requirements:
- Duplicate events must not increment progress twice.
- A completed quest cannot be completed again unless explicitly repeatable.
- Main quest unlock conditions must be explicit.
- Side quests must not block main progression unless explicitly designed.
- UI should explain objective progress and next step.

## 7. Collectible engine

Proposed categories:
- Lost Documents.
- Eco Relics.
- Nature Collection.
- Memory Fragments.

Each collectible needs a stable ID, title, description, category, location reference, optional condition, and journal content.

Requirements:
- Collection is idempotent.
- Unknown collectible IDs are rejected safely.
- Optional collectibles do not block the main story by default.
- UI confirms collection and updates the journal.
- Collection state is saved independently from Mission Mode rewards.

## 8. Cutscene engine

Cutscenes should be data-driven sequences where possible.

Conceptual step types:
- Dialogue.
- Actor movement.
- Camera movement/zoom.
- Wait.
- Fade.
- Story event.

Requirements:
- Configurable skip policy.
- Pause/resume support.
- Control lock while active.
- No duplicate playback on reload unless explicitly intended.
- Cleanup of tweens, timers, and event listeners.
- Reduced-motion alternative for camera movement and fades.
- If skipped, required story effects must still be applied exactly once.

## 9. Exploration and discovery

Discovery triggers may be based on:
- Entering a region.
- Reaching a landmark.
- Inspecting an object.
- Finding a hidden path.
- Reading a document.

Do not fire discovery repeatedly every frame. Use one-shot trigger state and persist discovery IDs.

## 10. Ending evaluator

The ending evaluator must be a pure domain function: input is a validated Story Mode state; output is one ending ID plus an explanation/debug trace.

Rules should have:
- Stable ID.
- Priority.
- Required/forbidden flags.
- Optional minimum values.
- Optional quest/choice requirements.

Define deterministic tie-breaking and fallback behavior. Do not evaluate endings based on UI state or timing-dependent events.
