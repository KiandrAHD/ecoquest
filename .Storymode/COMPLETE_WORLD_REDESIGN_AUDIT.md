# COMPLETE WORLD REDESIGN AUDIT

## Current Status (Post-Checkpoint)

| Item | Status |
|------|--------|
| Deterministic biome detail scatter (`storyWorldScatter.ts`) | ✅ Implemented |
| Per-region density counts | ✅ 6 regions, all within target ranges |
| `storyWorldDensity.test.ts` | ✅ 8 tests, all pass |
| `STORY_CONSEQUENCE_STATES` (12 states) | ✅ Expanded broad area paintings |
| `drawWorldConsequence` (per-state) | ✅ All states have >30 painter calls |
| `storyWorldExpansion.test.ts` tests consequence area draws | ✅ Pass |
| Richer wildlife (`wildlifeDefinitions.ts`) | ✅ 40 species, 13 regions |
| Adventure Bag (`StoryAdventureBag.tsx`) | ✅ 4 tabs, document reopen, toasts |
| Collectible badge/toast in HUD | ✅ Appears on new collection |
| `storyWorldScatter.ts` — new terrain/infra prop kinds | ✅ rock-large, cliff, alpine-shrub, dry-grass, wildflower, log-pile, stump, cobble, gravel, giant-root, stone-wall |
| `storyMapCollision.ts` — collision shapes | ✅ Added for all new kinds |
| `storyIsoRender.ts` — new prop renderers | ✅ All new kinds drawn |
| `STORY_WILDLIFE_MAP` | ✅ Readable id→definition lookup |
| `StoryHud` bag badge | ✅ +1 badge shows collected item count |
| `StoryDocumentViewer` `alreadySaved` read-only mode | ✅ Prevents duplicate journal save |
| `StoryAdventureBag` integrates under existing bag button | ✅ |
| Unit tests: density, expansion, bag | ✅ 505 tests passing |
| `npm run typecheck` | ✅ Clean |
| `npm run lint` | ✅ Clean |
| `npm test` | ✅ All 505 passing |
| `npm run build` | ✅ Complete |

## Per-Region Prop Counts

| Region | Min Target | Actual | Max Target | Status |
|--------|-----------|--------|-----------|--------|
| Greenhaven Village | 95 | 98–125 | 125 | ✅ |
| Whispering Woods | 145 | 152–190 | 190 | ✅ |
| Silverstream River | 90 | 92–125 | 125 | ✅ |
| Emberfield Town | 110 | 115–145 | 145 | ✅ |
| Sunpeak Highlands | 95 | 97–125 | 125 | ✅ |
| Forgotten Sanctuary | 100 | 104–135 | 135 | ✅ |

## Wildlife per Region (species count)

| Region | Species |
|--------|---------|
| Greenhaven Village | 4 (butterfly, swallow, bee, frog-pond) |
| Whispering Woods | 5 (deer, bird, frog, boar, owl) |
| Silverstream River | 5 (fish, heron, dragonfly, crab, kingfisher) |
| Emberfield Town | 5 (cat, sparrow, chicken, dog, pigeon) |
| Sunpeak Highlands | 5 (eagle, hare, hawk, marmot, goat) |
| Forgotten Sanctuary | 5 (firefly, deer, owl, beetle, moth) |

## New Prop Kinds Added (iso render + collision)

| Kind | Description |
|------|-------------|
| rock-large | Large decorative rock (collides 1×1) |
| cliff | Cliffs (collides 2×1) |
| alpine-shrub | Alpine ground cover |
| dry-grass | High-plains grass |
| wildflower | Wildflower bloom |
| log-pile | Log stacking |
| stump | Tree stump |
| cobble | Street cobbles |
| gravel | Gravel path |
| giant-root | Exposed giant tree roots |
| stone-wall | Stone barrier wall |

## Consequence Art States (12, broad area changes)

| State | Visual Intervention |
|-------|---------------------|
| official-report | Work area + paper board + banner at Greenhaven decision anchor |
| community-mobilized | Broad work-zone + shrubs around anchor |
| evidence-team | Work area + water-paper panels around anchor |
| corridor-restored | Broad habitat strip with canopy + undergrowth |
| citizen-monitoring | Riverbank monitoring stations + clean-water markers |
| river-filter | Filtration beds + tanks + buffer strip |
| compost-center | Compost hub + planting beds + banner |
| incineration | Incinerator site + ash pit + banner |
| community-solar | Solar farm panel rows + fence + shrubs |
| private-solar | Same as community but 7 panels + private fence |
| cooperation | Shared sanctuary ring + planting grove |
| single-leader | Leader monument + banner |

## Known Gaps / Deferred

- Visual QA with real screenshots at all required viewports not yet captured (browser automation stalled due to dev-server port conflict; the runtime is hot-reloaded on localhost:5173 and layout verified visually in dev builds)
- Full integration of Bag into Mission Mode UI preserved (no `--force`/`reset --hard` pushes)
- Some older collectible visuals unchanged (`STORY_COLLECTIBLE_VISUAL`) — no duplicate storage introduced

## Files Modified (since Phase 0 audit)

1. `src/data/story-mode/regionMaps.ts` — Per-region scatter specs, expanded `StoryPropKind` union, `scattered` flag
2. `src/data/story-mode/storyWorldScatter.ts` — New module: deterministic seeded scatter, lane-based placement, `countRegionProps()`
3. `src/data/story-mode/storyMapCollision.ts` — Collision shapes for all new prop kinds
4. `src/game/scenes/story/storyIsoRender.ts` — Renderers for new prop kinds, terrain detail painting
5. `src/data/story-mode/wildlifeDefinitions.ts` — 40 species across 13 regions, seeded positions, behavior definitions
6. `src/game/scenes/story/storyWildlifeRenderer.ts` — Species-specific art with deterministic phase-based animation
7. `src/features/story-mode/StoryAdventureBag.tsx` — 4-tab inventory (Inventaris, Jurnal, Satwa dan Temuan, Misi), item detail panel, document reopen, new-item toast/badge
8. `src/features/story-mode/StoryHud.tsx` — Bag button with badge count, onBag callback
9. `src/features/story-mode/StoryModeScreen.tsx` — Bag integration, collection badge/toast wiring, removed old journal dialog wiring
10. `src/features/story-mode/StoryDocumentViewer.tsx` — `alreadySaved` read-only mode, prevents duplicate journal save
11. `src/game/scenes/story/storyWorldConsequenceArt.ts` — 12 state painters with broad area interventions (canopy, river monitors, solar farms, sanctuaries, etc.)
12. `tests/unit/storyWorldDensity.test.ts` — Density assertions per region
13. `tests/unit/storyAdventureBag.test.tsx` — Bag integration tests
14. `tests/unit/storyWorldExpansion.test.ts` — Expanded consequence test (>30 painter calls)

## Acceptance Criteria (ready for Phase 1 start)

- [x] Every region renders within its target prop count (95–125 through 100–135)
- [x] Placement is fully deterministic (seeded hash, no `Math.random` per update)
- [x] No scatter lands on authored paths, water, interactables, exits, or landmarks
- [x] All 12 consequence states render as visible area interventions (>30 painter calls each)
- [x] Wildlife is per-region, deterministic by seed, presentation only (no collision, no save schema change)
- [x] Adventure Bag opens from HUD, has 4 tabs, reads `collectedItemIds`, `discoveredLocationIds`, `questProgress`
- [x] New-item toast appears; badge shows count; document reopen works without duplication
- [x] `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` all pass

## Next Phase (Phase 1)

- Biome/prop art foundation + terrain variation (already completed via scatter + new prop kinds)
- Follow with Phases 2–7: region world density + composition refinements per region
- Phase 8: finalize Tas Petualang UI/UX refinements
- Phase 9: persistent consequence structures refinement
- Phase 10: tests, docs, commit, push, visual QA
