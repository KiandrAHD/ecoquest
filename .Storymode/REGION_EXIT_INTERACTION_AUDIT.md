# Region Exit Interaction Audit

## State

- Branch: `main`
- Starting commit: `e9c81e8f6f091067cbcc1b852be0984b5b8f486c`
- Working tree: clean before work
- `origin/main`: matches local starting commit

## Existing architecture

- React `StoryModeScreen` calculates HUD navigation and owns Story Mode domain actions.
- Phaser `StoryWorldScene` owns movement, proximity, keyboard input, and exit emission.
- `gameBridge` is typed React/Phaser boundary.
- Story state lives under `gameStore.storyMode`; Story and Campaign save collections are independent.
- Region maps own stable exit IDs, locations, destination IDs, episodes, and unlock conditions.

## Exit flow findings

1. `forwardExitForRegion()` only matches an ID. It does not validate unlock conditions, destination map/episode, coordinate bounds, or approach tile.
2. React displays forward-exit route after main quest completes, but its `completedRegion` check is separate from Phaser `updateExits()` condition checks.
3. Phaser `updateExits()` puts an exit prompt on canvas but never emits `STORY_INTERACT_TARGET_CHANGED` for that exit. React mobile button stays disabled because it only enables when `target.id` exists.
4. Phaser target priority is implicit and split: `updateTarget()` picks nearest interactable first; `updateExits()` overwrites only in-canvas prompt afterwards. Exit is not one selected bridge target. This leaves React and Phaser target state contradictory.
5. `STORY_EXIT_ENTERED` is trusted by React without validating source region, stable exit ID, destination, or duplicate delivery.
6. Exit transition sets `restarting`, but does not clear touch/sprint or perform fade before emission. Destination is loaded without an explicit spawn payload.

## Protected files

Mission Mode scenes, mission engine, campaign content, and campaign save behavior remain untouched.

## Safe extension points

- `src/data/story-mode/regionProgression.ts`: shared exit validation.
- `src/game/scenes/story/StoryWorldScene.ts`: target priority, keyboard/mobile common handler, transition lifecycle.
- `src/features/story-mode/StoryModeScreen.tsx`: validated event handling and HUD/mobile target state.
- `src/game/bridge/events.ts`: Story-only payload/type expansion.
- Story-only unit/integration tests.

## Acceptance criteria

- Valid completed main quest exposes only validated forward exit.
- Same stable exit ID drives route, in-world prompt, mobile button, and transition.
- `E` and mobile `Interaksi` run same exit handler.
- Exit beats nearby non-essential interactables.
- One activation emits one validated transition, saves source checkpoint, fades, restarts destination at valid spawn, and activates destination main quest.
- All five forward links validate.

## Minimal plan

1. Add pure validated exit resolver shared by React and Phaser.
2. Make Phaser report exits as current `STORY_INTERACT_TARGET_CHANGED` target and prioritize them.
3. Validate exit payload again in React; ignore stale/duplicate/invalid events; pass destination spawn.
4. Add focused progression, interaction, and transition tests.
5. Run full checks and browser QA if runtime environment permits.
