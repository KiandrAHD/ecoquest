# EcoQuest Story Mode — Visual Redesign Report

**Scope:** Story Mode only. Mission Mode's isometric runtime, mission registry, progression, objectives, and controls were left intact.

## 1. Summary

Implemented four connected Story Mode upgrades:

1. Main Menu Story Mode feature hero and save-slot entry.
2. Local, three-slot save system with Mission/Story mode isolation and legacy migration.
3. Procedural 2.5D orthographic Story world renderer.
4. Data-driven character portrait dialogue UI.

All generated world and portrait art is original procedural placeholder art. No third-party art was added. Replace stable texture/component keys with commissioned art later without changing game state or interaction APIs.

## 2. Implemented — Main Menu and Save Flow

### Story Mode feature card

Files:

- `src/features/menu/MainMenu.tsx`
- `src/features/menu/StoryModeHeroCard.tsx`

Implemented:

- Dedicated, illustrated Story Mode hero panel. Not a recoloured secondary button.
- Forest green, emerald, warm gold, cream, water, and earth palette.
- Explicit state badge: `NEW ADVENTURE`, `STORY IN PROGRESS`, or `COMPLETED`.
- Hover, focus-visible, press, and active feedback on CTA.
- CTA opens save-slot selection. Never starts Story gameplay directly.
- Mission Mode main action now also opens its own save-slot selection.

### Three-slot local saves

Files:

- `src/services/storage/saveSlots.ts`
- `src/features/save-slots/SaveSlotsScreen.tsx`
- `src/features/save-slots/SaveSlotsArtwork.tsx`
- `src/features/save-slots/saveSlotActions.ts`
- `src/stores/gameStore.ts`
- `src/stores/appStore.ts`
- `src/services/storage/clearAllData.ts`

Implemented:

- Exactly three visible slots: `slot-1`, `slot-2`, `slot-3`.
- Slot metadata: mode, display name, created time, last played, playtime, full state snapshot.
- Mission and Story slots cannot cross-load or overwrite each other.
- Empty slot supports explicit new-game confirmation.
- Occupied compatible slot supports continue.
- Occupied incompatible slot is visibly disabled and explains why.
- Delete requires explicit irreversible confirmation. Delete targets one slot only.
- Active slot is autosave target. Existing legacy save key remains mirrored for backward compatibility.
- Autosave storage failure returns failure status; no throw/crash.
- New storage key: `ecoquest.slots.v1`.
- Legacy `ecoquest.save.v1` migration goes to Slot 1 only if slot store does not exist. Legacy key remains as recovery backup.
- Corrupt/invalid slot payload returns three safe empty slots; no silent data deletion.
- Full erase includes `ecoquest.slots.v1`.

### Migration semantics

- Story-only legacy progress migrates as `story`.
- Mission or combined legacy progress migrates as `mission`; all existing Story namespace data remains in state snapshot.
- Migration is idempotent after first slots write.
- Future/invalid schema payloads are rejected to safe defaults.

## 3. Implemented — 2.5D Story World

Files:

- `src/game/scenes/story/StoryWorldScene.ts`
- `src/game/scenes/story/storyTextures.ts`
- `src/game/scenes/story/storyCharacterRenderer.ts`
- `src/game/scenes/story/storyCharacterLook.ts`
- `src/game/scenes/story/storyGeometry.ts`

### Rendering

Implemented orthographic top-down 2.5D presentation:

- Cached procedural grass ground tiles with organic variation.
- Dirt paths with grain, worn edges, and stone detail.
- Animated water tile flow and shoreline highlights.
- Layered tree canopies, trunks, shadows, leaf details, and reduced-motion-safe sway.
- Rock props with facets, moss, and ground shadows.
- House props with lit windows, roof variation, foundation, and shadows.
- Hedge-style world borders.
- Animated collectible/inspection props.
- Ambient warm-light/vignette overlay.
- Falling leaf particles when reduced motion is not requested.

### Characters

Implemented real character visuals:

- Player and NPCs have body, head, clothing, hair, face, arms, legs, shoes, and foot shadow.
- Deterministic per-character appearance derived from central character ID and accent.
- Idle breathing and walk bob/limb cycle.
- Cardinal directional facing; diagonal input resolves to dominant cardinal direction.
- NPCs use same visual language as player.

### World correctness and performance

Implemented:

- Foot-point Y depth sorting for player, NPCs, trees, buildings, and props.
- Collision remains authored blocker rectangles; visual canopy height does not affect collision footprint.
- Axis-separated collision preserves sliding against blockers.
- Camera follows player smoothly, clamps to world bounds, clamps zoom from `0.72` to `1.25`, and recalculates on resize.
- Region changes restart only Story scene and preserve Mission Mode isolation.
- Procedural textures are cached by palette signature. No per-frame texture or GameObject construction.
- Scene bridge listeners, tweens, particles, and resize hooks are tied to scene cleanup.
- `prefers-reduced-motion` disables foliage sway, water scrolling, prop bobbing, exit pulse, and particles.

### Placeholder asset manifest

| Runtime asset | Source | Replacement path |
|---|---|---|
| Grass/path/water | `storyTextures.ts` canvas cache | Replace texture drawing under stable keys |
| Trees/rocks/houses | `storyTextures.ts` canvas cache | Replace texture drawing under stable keys |
| Player/NPC sprites | `storyCharacterRenderer.ts` Graphics | Replace actor renderer, retain `StoryActor` API |
| Dialogue portraits | `CharacterPortrait.tsx` SVG | Replace SVG with licensed portrait files, retain registry API |
| Ambient leaves/light | `storyTextures.ts` canvas cache | Replace texture source, retain scene integration |

## 4. Implemented — Portrait Dialogue

Files:

- `src/domain/story-mode/worldTypes.ts`
- `src/domain/story-mode/dialogueTypes.ts`
- `src/data/story-mode/characterDefinitions.ts`
- `src/features/story-mode/CharacterPortrait.tsx`
- `src/features/story-mode/StoryDialogueOverlay.tsx`

Implemented:

- Centralized portrait metadata per Story character.
- Portrait presentation: background, ring/frame, pose, safe fallback.
- Expression vocabulary: `neutral`, `happy`, `sad`, `surprised`, `concerned`, `angry`, `thinking`.
- Dialogue node supports optional `expression` metadata.
- Player speech resolves player portrait.
- Narration/unknown speaker resolves intentional parchment fallback, never broken image.
- Desktop: portrait + speaker identity + text + choices.
- Mobile: portrait stays visible beside text; choices stack below; close/action controls meet touch target sizing.
- Typewriter reveal, skip control, continue indicator, keyboard-visible focus styles.
- Node-level action lock prevents duplicate advance/choice execution.
- Speaker swap updates name and portrait together.

## 5. Tests Added

Files:

- `tests/unit/saveSlots.test.ts` — 24 tests.
- `tests/integration/storyMenuAndSlots.test.tsx` — 10 tests.
- `tests/unit/storyPortraitDialogue.test.tsx` — 9 tests.
- `tests/unit/storyWorldGeometry.test.ts` — 9 tests.

Coverage includes:

- Exact three slots.
- Slot isolation, autosave target, reload survival, playtime, deletion isolation.
- Storage write failure, corruption recovery, invalid count, future schema rejection.
- Legacy Mission and Story migration and idempotency.
- Main Menu hero states and route-to-slots behavior.
- Confirmation before deletion and mode mismatch guard.
- Portrait registry, all expressions, speaker validation, fallback portrait, speaker swap, close behavior.
- 8-way movement normalization, cardinal facing, equal diagonal speed, foot-depth ordering, collision bounds, responsive zoom range.

## 6. Commands Executed

Executed after implementation:

```text
npm run typecheck   PASS
npm run lint        PASS
npm test            PASS — 46 files, 349 tests
npm run build       PASS
```

Build retains existing large-chunk warning from Vite reporter. Build succeeds.

## 7. Visually Verified

Live Chromium pass completed at 390×844:

- Story hero card rendered from Main Menu.
- Save-slot screen showed exactly three slots.
- New-game confirmation appeared before gameplay.
- Story world loaded with terrain, paths, water, houses, trees, NPCs, labels, camera, controls, and dialogue overlay.
- Mobile dialogue kept portrait visible, text readable, and controls inside viewport.
- Dialogue overlay showed Aruna portrait/name and continue control.

Not visually verified in this pass:

- 1920×1080
- 1366×768
- tablet portrait/landscape
- 360×800
- 412×915
- Mission Mode live regression path

Automated React/integration coverage passed. Remaining canvas checks need live-browser passes because jsdom does not render Phaser/WebGL.

## 8. Mission Mode Regression Boundary

Protected and unchanged:

- Mission isometric `WorldScene`.
- `MissionWorldRegistry`.
- Six mission data/progression logic.
- Mission objectives, assessments, decisions, and campaign `story` namespace.
- Mission canvas lifecycle.

Shared changes only:

- Main Menu Mission entry now routes through Mission-mode slot selection.
- Game store autosave mirrors active slot and legacy save key.
- Full local-data erase recognizes slots storage key.

## 9. Follow-up

1. Perform live-browser viewport matrix and Mission Mode regression.
2. Replace procedural documented placeholders with approved original/licensed art if art production begins.
3. Add authored per-line dialogue expressions as narrative editing progresses.
4. Consider replacing legacy save mirroring after an announced post-migration retirement period.
