# Full Campaign Stabilization Report

Date: 2026-12-07 · Branch: `main` · HEAD baseline: `34e64b4`

Objective: complete the campaign reboot pass on Story Mode — kill the
Forgotten Sanctuary white screen, make decisions immutable, fix navigation and
collision, add persistent world consequences and sprint+stamina, then prove the
full six-region campaign and Mission Mode regression.

## 1. Forgotten Sanctuary white-screen crash — FIXED
- Root cause: `charset hash >> 3` / `>> 6` in `storyCharacterLook.ts` turned
  `"penjaga"`'s 32-bit hash (bit 31 set) into a negative index → `hair` /
  `hairStyle` were `undefined` → `CharacterPortrait.hex(undefined)` threw, and
  the whole React tree unmounted.
- Fix: unsigned shifts (`>>>`), regression test iterates every authored
  character (`storyCharacterLook.test.ts`).
- Added focused `StoryErrorBoundary` around the Story surface (`App.tsx`) with
  "Coba lagi" retry and "Kembali ke Menu"; never auto-reloads, never silently
  swallows (logs the stack). `storyErrorBoundary.test.tsx` covers both actions.
- Browser verified: sanctuary finale opens the `dlg-penjaga` portrait.

## 2. Immutable canonical choices — FIXED
- `record-choice` in `storyEffectExecutor.ts` is now canonical per `choiceId`:
  the first committed option wins; a later different option is rejected and
  traced (`rejected-choice-already-committed`), state unchanged. The origin
  `dialogueId` is stamped on the record (was `""`).
- `dialogueEngine.getAvailableChoices` hides options whose `record-choice` id is
  already committed; `storyModeActions.chooseDialogueOption` early-returns on a
  committed choice id.
- `dlg-penjaga` offers the final vision choice once only
  (`sanctuary-vision-committed` gates the node).
- Save normalization keeps the earliest valid record per `choiceId`.

## 3. Silverstream navigation / collision — FIXED
- Movement now blocks water tiles except where a bridge covers them
  (`storyMapCollision.ts` expands water into per-tile blockers that skip
  bridge tiles), so the pixel collider, A* and minimap agree.
- Navigation already used the same `makeTileWalkable`; the new automated
  objective reachability checks (section 7) prove spawn → every objective.

## 4. Sunpeak / Emberfield progression — VERIFIED
- `mq-emberfield` `interact-sorting` resolves to `emberfield-sorting-bin`
  (`dlg-emberfield-sorting`), `mq-sunpeak` `inspect-panels` resolves to
  `sunpeak-panel-site` (`dlg-sunpeak-panel-site`). No target/dialogue mismatch.
- Validator + `storyFullCampaign.test.ts` drive all six chapters to completion.

## 5. Persistent choice-driven world effects — FIXED
- New `worldEffectMapping.ts`: the single source mapping each committed option
  (and the woods completion) flag to a `regionId → state` variant + anchored
  in-world sign label.
- `applyStoryEffects` derives `regionStates` from canonical choice records at
  the end of every transaction (idempotent, precisely-once by construction);
  `normalizeStoryModeState` back-fills `regionStates` on load for legacy saves
  (flag fallback, oldest-first preserved).
- Story world scene renders a small anchored sign for the current region's
  variant, fades in unless reduced motion. Browser verified
  ("Pemantauan Warga" at Silverstream).

## 6. Sprint + stamina — FIXED (desktop + mobile)
- Pure config/logic in `storyGeometry.ts` (`STORY_SPRINT_CONFIG`):
  max 100, drain 22/s, regen 14/s, recovery delay 700ms, min threshold 10,
  multiplier 1.6 (≈304 px/s sprint vs 190 walk). Delta-time clamped; the move
  vector is unit-normalized so diagonals gain nothing.
- Desktop: Shift-to-hold (`W,A,S,D`+arrows unchanged). Mobile: dedicated "Lari"
  hold button (`VirtualController`), pointer capture with cancel/leave/blur/
  unmount/visibility release; `PLAYER_INPUT.sprint` is merged into every
  movement emit so direction presses never drop sprint state.
- Stamina bar in Story HUD (yellow, red when exhausted). Disabled during
  dialogue/pause/journal/ending.
- Tuned/verified in browser: 312 px/s sprint, drain 100→76 in 1s, regen after
  release. `storySprint.test.ts` covers drain/regen/threshold.

## 7. Full six-region campaign — VERIFIED
- `validateStoryProgression()` now also resolves every main quest objective to
  its world target and BFS-checks spawn→target reachability; empty result.
- `storyFullCampaign.test.ts`: fresh save → all six chapters → five committed
  choices → all six `regionStates` → save round-trip → rejected second option.

## 8. Mission Mode regression — PASS
- `npm test`: 58 files / 419 tests passed (baseline 53/405 + 5 new files).
- `npm run typecheck` / `npm run lint` / `npm run build` all pass (build
  reports the pre-existing >1600 kB chunk warning only).

## Status table
| # | Item | Status |
|---|---|---|
| 1 | Sanctuary white screen fix | Implemented · Unit tested · Integration tested · Browser verified |
| 2 | Immutable canonical choices | Implemented · Unit tested · Integration tested · Browser verified |
| 3 | Silverstream nav/collision | Implemented · Unit tested · Integration tested |
| 4 | Sunpeak/Emberfield progression | Implemented · Unit tested · Integration tested |
| 5 | Persistent world effects | Implemented · Unit tested · Integration tested · Browser verified |
| 6 | Sprint + stamina | Implemented · Unit tested · Browser verified |
| 7 | Full six-region campaign | Implemented · Unit tested · Integration tested |
| 8 | Mission Mode regression | Implemented · Unit tested · Integration tested |

## Deferred
- Full ending browser playthrough to final credits (automated campaign reaches
  both endings in unit coverage).
- Tablet/small viewport sprint-button layout capture.
- Mission Mode chunk-size warning (pre-existing).
