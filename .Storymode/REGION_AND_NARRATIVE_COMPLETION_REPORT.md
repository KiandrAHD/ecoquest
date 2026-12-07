# EcoQuest Story Mode — Region & Narrative Completion Report

**Branch:** `main` · **Baseline:** `f0e489c` · **Date:** 2026-12-07

## Summary

This pass completes and polishes the Story Mode campaign across all six
regions. It fixes three user-visible defects — a green collision-debug grid
appearing after region transitions, the "no active mission" dead-end after
arriving in Whispering Woods, and the missing next-destination guidance after
completing a region — and redesigns Whispering Woods so its named locations
are legible, distinct, and reachable.

Mission Mode is untouched.

## Root causes found and fixed

### 1. Green overlay after region transitions (visual corruption)

Two mechanisms changed the region at once:

- `StoryWorldScene` handled `STORY_SET_REGION` with `scene.restart(...)`.
- `StoryModeScreen` changed the `regionId` prop, so `GameCanvas`'s effect
  (deps on `storyRegionId` / `storyEpisodeId`) destroyed and recreated the
  whole `Phaser.Game`.

The race left stale `Graphics` behind. Fix (both halves):

- `StoryModeScreen` captures the Phaser boot region once
  (`bootRegion`) and never pushes a new region prop, so region changes never
  tear down the runtime; transitions are owned solely by the bridge/scene.
- The collision-debug overlay was extracted to
  `collisionDebugOverlay.ts` and is now drawn **red / blue / cyan / white only
  — never green**. A leaked overlay is unmistakable, and the invariant is
  asserted by test. `cleanupRun()` remains idempotent and now also resets the
  debug overlay and the new exit target on every transition.

### 2. "Tidak ada misi aktif" after entering Whispering Woods (softlock)

`mq-woods` was only started by the `dlg-nara` entry node, so the HUD showed
no mission until the player happened to talk to Nara — and worse, exploring
first consumed the sick-tree trigger.

Fixes:

- `enterStoryRegion` auto-starts the region's main quest on arrival
  (prerequisite-gated via the effect executor), so a live objective exists
  from the first frame in every region.
- `applyQuestEvent` no longer persists event keys for events that cannot
  advance a live objective; exploring before a quest starts can no longer
  permanently lose its trigger.

### 3. No guidance after completing a region

Exits were silent proximity triggers. Now:

- Exits require an explicit **E / Interact** press (chosen over walk-through
  portals for recovery safety and clear feedback). A live prompt names the
  exit; entering the radius alone never changes region.
- After a region's main quest completes, the HUD switches to destination
  guidance: next region name, the compass direction to its gate (computed
  from the actual exit coordinates), and the minimap/world pin now targets
  the forward exit. The alarming "TIDAK ADA MISI" state is gone; the panel
  always shows an instruction.
- Arrival toasts announce the region and its first objective.

## Whispering Woods redesign

The map was rebuilt as three readable clearings joined by trails:

1. **Ranger Station (west)** — Nara's post on the old trail.
2. **Whispering Clearing (centre)** — the mandatory inspections: diseased
   trees and the hidden animal corridor.
3. **East crossing** — a wooden arch gate to Silverstream.

Forest mass is now layered canopy broken by trail corridors, with a winding
footpath, canopy-shade ground pools, ferns, mushrooms, and roots as ground
detail. The sick trees are a distinct pale, sparse, leaning silhouette so the
clue reads at a glance and cannot be confused with healthy canopy.

## Named-location improvements

New data-driven prop kinds (`silt-mound`, `algae-patch`, `river-foam`,
`compass-stone`, `sick-tree`, `logbook`, `fallen-log`, `fern`, `mushrooms`,
`roots`, `canopy-shadow`, `arch-gate`) give each named place its actual
subject instead of an identical coloured marker:

- Greenhaven: silt mound (Endapan Lumpur), algae patch (Lumut Air), river
  foam (Busa Sungai), and an arch gate at the Woods exit. The well already
  used a `well` prop.
- Woods: sick trees, fallen logs on the corridor, the logbook stump, ferns /
  mushrooms / roots, canopy shade, and arch gates at both exits.
- Ground decor (`ground: true`) is drawn below every actor and never
  occludes prompts; collision footprints live in the single authoritative
  model (`storyMapCollision.ts`).

## Progression validator

`storyProgressionValidator.ts` (BFS over the authoritative walkability model)
asserts, for every region:

- the spawn tile is walkable;
- every interactable, landmark, and exit is reachable from spawn;
- the forward progression exit exists and points to the documented next
  region, and the chain terminates at the finale.

A test also asserts `validateStoryContent()` stays clean. Used during
development it caught one real defect (a Silverstream downstream target
sealed behind the water band), which was fixed by moving the station onto
the far bank path.

## Regression coverage

`tests/unit/storyRegionTransition.test.ts` adds:

- the overlay colour invariant (no green-dominant colour is ever drawn);
- six consecutive region transitions leave **no** debug layer behind without
  a browser refresh;
- the overlay cannot be enabled without an explicit dev opt-in, even
  repeatedly;
- the progression validator reports no unreachable content.

## Verification

- `npm run typecheck` — pass
- `npm run lint` — pass
- `npm test` — 53 files / 405 tests pass (Mission Mode included)
- `npm run build` — pass (existing large-chunk warning only)

## Known limits

- Story art remains procedural placeholder art (documented
  `ponytail:` extension points in `storyPropTextures.ts`).
- No live browser visual QA was possible in this environment; reachability
  and overlay behaviour are covered by automated tests instead.
- The main bundle still exceeds the chunk-size warning threshold
  (pre-existing); splitting is future work.
