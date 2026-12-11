# Biome World Expansion — Phase 0 Audit

**Date:** 2026-12-11
**Baseline:** `415ad95` on `main` (clean tree, in sync with `origin/main`).
**Scope:** Story Mode isometric 2.5D world expansion across all six regions.

---

## 1. Findings

### 1.1 What already exists (reuse, do not rebuild)

| Concern | File | State |
|---|---|---|
| Iso projection | `src/game/scenes/story/storyIso.ts` | Complete, tested. Logical world pixels are truth; screen is derived. |
| Terrain/prop painter | `src/game/scenes/story/storyIsoRender.ts` | Draws tile terrain, blockers and a fixed set of `StoryPropKind`s. |
| Shared iso toolkit | `src/game/art/iso.ts` | `isoTree` (round/pine/palm/bush), houses, stall, solar, etc. Read-only. |
| Map data | `src/data/story-mode/regionMaps.ts` | 6 maps, each a plain rectangle + blockers + water + paths + props. |
| Collision | `src/data/story-mode/storyMapCollision.ts` | `PROP_FOOTPRINT` + `NON_BLOCKING` sets keyed by `StoryPropKind`. |
| Progression validator | `src/data/story-mode/storyProgressionValidator.ts` | Ensures every objective/interactable/exits reachable from spawn. |
| World-consequence mapping | `src/engine/story-mode/worldEffectMapping.ts` | choice/flag → `regionStates` value + label + anchor. Tested. |
| Scene | `src/game/scenes/story/StoryWorldScene.ts` | Movement, NPC wander, interactables, exits, nav marker, atmosphere. |
| Bridge | `src/game/bridge/events.ts` | Typed Story events. |

### 1.2 Actual problems found

1. **Thin, near-identical regions.** Every map is mostly grass with a handful of
   props; the same `tree-large` round canopy is reused everywhere. There is no
   biome identity: Sunpeak looks like Greenhaven recoloured.
2. **Dead legacy renderer.** `src/game/scenes/story/storyPropTextures.ts` imports
   only a type from `storyTextures.ts`; `ensureStoryTextures()` is never called.
   Both files are leftovers from the pre-isometric top-down renderer. Only
   `ensureAmbientTexture`/`ensureLeafTexture` from `storyTextures.ts` are used.
   → Do **not** extend the dead texture system; extend the iso painter instead.
3. **No wildlife.** No fauna data, renderer, behaviour, or observation.
4. **Collectibles are generic markers.** `renderInteractables()` draws one
   floating rounded-rect marker for *every* non-NPC interactable (inspect and
   collect alike). There is no physical model, no collection animation, and no
   removal: `collectStoryItem()` only appends to `collectedItemIds`. Re-opening
   the region still shows the marker and still lets the player collect again.
5. **`updateTarget()` ignores `collectedItemIds`.** A collected item keeps
   prompting and re-collects (idempotent in state, but the world does not
   reflect it).
6. **No document reading flow.** The village notice collectible is picked up
   like any other item; there is no news/document viewer.
7. **World consequences are only a text sign.** `drawWorldEffectSign()` draws a
   single `add.text` label at the decision anchor. There is no structural
   change (compost yard, filter plant, solar ownership, etc.) and no live
   redraw when a choice is committed while the scene is live.
8. **Region gates are abstract.** Exits are a pulsing circle + label. Only
   Greenhaven/Woods have an `arch-gate`; the other transitions have no physical
   gate.
9. **Ambient life is limited to NPC stroll.** `storyTextures` leaf particles
   exist, but no clouds/wind/mist/fauna for highlands/sanctuary.

### 1.3 Files impacted (planned)

- `src/data/story-mode/regionMaps.ts` — new prop kinds, richer authoring, gates.
- `src/data/story-mode/wildlifeDefinitions.ts` (**new**) — species + spawns.
- `src/data/story-mode/documentDefinitions.ts` (**new**) — notice content.
- `src/data/story-mode/collectibleVisuals.ts` (**new**) — collectible model map.
- `src/game/scenes/story/storyIsoRender.ts` — biome vegetation + new props.
- `src/game/scenes/story/storyWildlifeRenderer.ts` (**new**) — fauna art/behaviour.
- `src/game/scenes/story/storyWorldConsequenceArt.ts` (**new**) — structures.
- `src/game/scenes/story/storyBackdrop.ts` (**new**) — mountains/mist layers.
- `src/game/scenes/story/StoryWorldScene.ts` — wildlife, collectibles, gates,
  consequences, live redraw.
- `src/features/story-mode/StoryDocumentViewer.tsx` (**new**) — notice reader.
- `src/features/story-mode/StoryModeScreen.tsx` — open reader, journal toast.
- `src/game/bridge/events.ts` — `"wildlife"` interact kind.
- `tests/unit/*` — new renderer/wildlife/collectible/consequence tests.

## 2. Technical solutions

- **Data-driven biome art:** encode vegetation identity in the prop kind
  (`palm`, `bamboo`, `banana`, `pine`, `reed`, `fern-cluster`, `ancient-tree`,
  `ruin-pillar`, …) and in `tree-large`/`tree-small` `variant` (0 round, 1 pine,
  2 palm, 3 broad, 4 ancient). No region lookup needed inside the painter.
- **Wildlife as its own layer** (NOT story NPCs): species data +
  `storyWildlifeRenderer` + a scene-owned behaviour loop with deterministic
  seeded wander. Observations reuse the existing idempotent
  `discoverStoryLocation` id space — **no save schema change required**.
- **Collectibles:** a `collectibleVisuals` registry maps each existing id → prop
  kind. The scene draws the physical prop at the interactable anchor, skips it
  when `collectedItemIds` already contains the id, subscribes to the store, and
  plays a lift/fade/particle animation then destroys the object + its
  label/marker.
- **Document viewer:** a React overlay opened from `StoryModeScreen` when the
  interaction targets the notice, then "Simpan ke Jurnal" commits the existing
  `collectStoryItem()`.
- **Consequences:** `storyWorldConsequenceArt` draws per-region, per-state
  structures; the scene redraws them from `regionStates` on create and on every
  story-store change (live update, no re-entry needed).

## 3. Potential regressions

- New blocking props could seal a path/objective → mitigated by authoring decor
  as non-blocking and running `validateStoryProgression()` + collision tests.
- Collectible removal changes `updateTarget()` behaviour → existing
  `storyExitInteraction`/objective-marker tests must still pass.
- `StoryInteractKindPayload` gains `"wildlife"` → additive union member only.
- Dead `storyPropTextures.ts` left untouched (deletion is out of scope; noted).

## 4. Acceptance criteria

- All six regions have distinct biome identity and dense authored detail.
- Every collectible has a physical model, animates out, and stays gone after
  reload and after re-entering the region; duplicate collection is rejected.
- Wildlife exists in every region, is observable, never blocks the player, and
  observations persist idempotently.
- The village notice opens a readable document viewer and can be saved.
- Each choice produces a distinctly different, persistent world structure.
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` all pass.
- Mission Mode untouched.
