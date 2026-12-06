# 05 — Technical Architecture and Repository Integration

## 1. Architecture objective

Add Story Mode without destabilizing the current game. Prefer a parallel domain and scene architecture with minimal shared integration points.

The repository's actual architecture must be audited before implementation. The structure below is a target proposal, not a claim about existing files.

## 2. High-level layers

### Presentation layer
React screens and overlays: mode selection, Story Mode home, HUD, dialogue, choices, journal, pause, ending.

### Game runtime layer
Phaser scenes and systems: top-down world, movement, collision, camera, NPC and interactable rendering.

### Story domain layer
Pure TypeScript engines: conditions, effects, dialogue progression, quests, collectibles, region progression, ending evaluation.

### Persistence layer
Serialization, validation, migration, autosave, checkpoint, reset.

### Content layer
Static definitions for regions, maps, characters, dialogue, quests, collectibles, cutscenes, and endings.

## 3. Scene isolation

Recommended conceptual scene separation:
- Existing Mission Mode scenes remain responsible for Mission Mode.
- `StoryBootScene`: Story Mode-specific boot/configuration if needed.
- `StoryPreloadScene`: Story Mode asset loading.
- `StoryWorldScene`: Top-Down 2D world.
- `StoryTransitionScene`: optional transition orchestration.

Do not repurpose the existing mission world scene if it is coupled to isometric maps, `MissionId`, mission objectives, or mission registries.

## 4. Phaser lifecycle

If the current application uses one Phaser.Game instance, keep that lifecycle unless the audit proves a different safe approach is necessary.

Preferred approach:
- One application-owned Phaser runtime.
- Register both mode scene families.
- Start/stop/sleep/wake scenes according to existing lifecycle conventions.
- Ensure only one active gameplay scene at a time.
- Ensure React unmount and route transitions do not leak game instances.
- Do not create a second Phaser.Game merely to simplify Story Mode.

Scene transitions must define which scene is stopped, slept, or removed. Preserve asset cache and event behavior intentionally.

## 5. Suggested target folder structure

Adapt this structure to existing repository conventions:

```text
src/
  domain/
    story-mode/
      storyTypes.ts
      dialogueTypes.ts
      questTypes.ts
      worldTypes.ts
      endingTypes.ts
  engine/
    story-mode/
      storyEngine.ts
      storyConditionEvaluator.ts
      storyEffectExecutor.ts
      dialogueEngine.ts
      questEngine.ts
      collectibleEngine.ts
      endingEvaluator.ts
  data/
    story-mode/
      worldDefinitions.ts
      regionDefinitions.ts
      characterDefinitions.ts
      dialogueDefinitions.ts
      questDefinitions.ts
      collectibleDefinitions.ts
      cutsceneDefinitions.ts
      endingDefinitions.ts
  features/
    story-mode/
      StoryModeHome.tsx
      StoryHUD.tsx
      DialoguePanel.tsx
      ChoicePanel.tsx
      QuestTracker.tsx
      StoryJournal.tsx
      PauseMenu.tsx
      EndingScreen.tsx
  game/
    scenes/
      story/
        StoryBootScene.ts
        StoryPreloadScene.ts
        StoryWorldScene.ts
    systems/
      story/
        TopDownMovement.ts
        StoryCollisionSystem.ts
        StoryInteractionSystem.ts
        StoryTriggerSystem.ts
        StoryCameraSystem.ts
  stores/
    storyModeStore.ts
  services/
    storage/
      storySave.ts
```

## 6. State boundaries

Conceptually:

```ts
interface GameState {
  // Existing state must retain its current semantics.
  // Existing mission-related fields are not renamed or repurposed.
  storyMode: StoryModeState;
}
```

Do not copy the conceptual shape literally if the repository uses another state composition. Extend through the existing approved store pattern.

## 7. React ↔ Phaser communication

Use the repository's existing typed bridge if it is safe and generic. Add Story Mode-specific event names and payload types without changing existing event meanings.

Possible events:
- `story:scene-ready`
- `story:interaction-requested`
- `story:dialogue-started`
- `story:dialogue-finished`
- `story:choice-selected`
- `story:quest-updated`
- `story:item-collected`
- `story:cutscene-started`
- `story:cutscene-finished`
- `story:checkpoint-saved`

All event subscriptions must have matching cleanup. Events from presentation are requests, not trusted proof that an objective was completed. Domain validation must occur before state mutation.

## 8. Dependency direction

Preferred dependency direction:

`React UI → Story Mode application/controller → Story domain engine → Story Mode state/persistence`

`Phaser runtime → Story interaction adapter → Story Mode application/controller`

The domain engine should not import Phaser or React. Phaser scenes should not contain large narrative rule sets. React components should not directly manipulate Phaser internals.

## 9. Shared infrastructure policy

Potentially reusable after audit:
- Phaser runtime lifecycle.
- Generic input abstraction.
- Generic audio service.
- Generic event bridge infrastructure.
- Common React layout primitives.
- Generic storage utilities.

Do not share by default:
- Mission objective engine.
- Mission unlock rules.
- Mission district registry.
- Mission reward logic.
- Mission-specific camera and map systems.
- Mission narrative flags.

## 10. Performance and resource management

- Load only assets required for the active Story Mode region where practical.
- Avoid creating/destroying large numbers of display objects every frame.
- Use stable update loops and avoid React state updates at frame frequency.
- Dispose timers, tweens, listeners, and input bindings.
- Keep map dimensions and texture sizes reasonable for target devices.
- Profile on lower-end mobile hardware before release.
