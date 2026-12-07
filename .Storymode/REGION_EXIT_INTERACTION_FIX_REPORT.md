# Region Exit Interaction Fix Report

## Root cause

Phaser `StoryWorldScene.updateExits()` selected unlocked exit and changed only its canvas prompt. It never published exit as `STORY_INTERACT_TARGET_CHANGED`. React therefore kept mobile `Interaksi` disabled or pointed at nearby NPC/object while Phaser would travel on `E`. React and Phaser also resolved exit validity separately, and React trusted exit transition payload destinations.

## Fix

- Added `validateStoryExit()` for stable ID, map bounds, destination region, destination episode membership, valid radius, and walkable approach validation.
- `forwardExitForRegion()` now returns only validated authored forward exit.
- Phaser validates exits once per scene and uses same valid exit set for route interaction.
- Exit target has deterministic priority over nearby interactables.
- Phaser publishes exit as current Story interaction target with `kind: "exit"` and prompt `Masuk <destination>`.
- E key and mobile `STORY_REQUEST_INTERACT` call same guarded `enterExit()` path.
- Paused/dialogue/restarting/invalid-condition exits cannot activate.
- Transition clears touch and sprint input, hides target prompt, fades out, and emits one event.
- React validates current source forward exit, destination, episode, and event duplication before state mutation.
- Destination spawn is explicitly passed to Phaser and checkpoint saved at valid destination spawn.
- Locked exits publish explanatory HUD hint without becoming actionable targets.

## Five transitions

| Source | Exit | Destination | Data/route test |
|---|---|---|---|
| Greenhaven Village | `exit-greenhaven-woods` | Whispering Woods | pass |
| Whispering Woods | `exit-woods-river` | Silverstream River | pass |
| Silverstream River | `exit-river-emberfield` | Emberfield Town | pass |
| Emberfield Town | `exit-emberfield-sunpeak` | Sunpeak Highlands | pass |
| Sunpeak Highlands | `exit-sunpeak-sanctuary` | The Forgotten Sanctuary | pass |

## Tests executed

- Focused exit tests: 2 files, 14 tests passed.
- Full test suite: 62 files, 462 tests passed.
- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run build`: passed. Existing large-chunk warning remains.

## Browser QA evidence

Local browser access attempted through `agent-browser`. Existing Vite process was already running on `http://localhost:5173/`; home page loaded successfully. Full completed-save gameplay reproduction was not completed because no prepared completed Greenhaven save or browser automation harness exists. Canvas screenshot, desktop E activation, mobile tap activation, and all five manual runtime transitions remain pending.

## Mission Mode regression

No Mission Mode source or semantics changed. Changes stay in Story Mode scene, Story Mode bridge payloads, Story Mode progression, Story Mode React screen, and Story Mode tests. Full suite includes Campaign/Mission regression tests and passed.

## Files changed

- `.Storymode/REGION_EXIT_INTERACTION_AUDIT.md`
- `.Storymode/REGION_EXIT_INTERACTION_FIX_REPORT.md`
- `src/data/story-mode/regionProgression.ts`
- `src/features/story-mode/StoryModeScreen.tsx`
- `src/game/bridge/events.ts`
- `src/game/scenes/story/StoryWorldScene.ts`
- `tests/integration/storyExitTransition.test.tsx`
- `tests/unit/storyExitInteraction.test.ts`

## Commit

- `534b4ab50556b0a78e58f9479e9af6bf98856ee6` — `fix(story-mode): repair region exit interaction and transitions`
- Pushed to `origin/main` (`e9c81e8..534b4ab`); remote SHA verified identical.

## Remaining limitations

- Browser runtime QA needs a prepared completed Story Mode save and visual inspection at desktop/mobile sizes.
- Transition fade uses Phaser scene fade plus existing scene restart lifecycle; no separate transition scene added.
- Locked-exit wording remains HUD-level guidance, not a separate enabled interaction button.
