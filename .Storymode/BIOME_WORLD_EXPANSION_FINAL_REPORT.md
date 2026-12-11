# Story Mode Biome World Expansion — Final Report

**Date:** 2026-12-11  
**Commit:** `39c78c9 feat(story-mode): add biome world expansion with wildlife and physical collectibles`  
**Push:** successful, `origin/main` advanced from `415ad95` to `39c78c9`.

## Change summary

- Built data-driven biome prop vocabulary and rendered it through existing isometric projection/depth system.
- Added deterministic wildlife definitions/rendering. Fauna never collide; interactive species save observations as idempotent discovery IDs.
- Replaced generic collectible markers with physical per-item models. Collection removes model immediately and remains removed from `collectedItemIds` on reload/re-entry.
- Added duplicate-safe `collectStoryItem()` outcomes: `new`, `duplicate`, `invalid`.
- Added readable document viewer for Greenhaven notice, Woods logbook, Sunpeak energy plan. Documents only collect through explicit **Simpan ke Jurnal**.
- Replaced consequence text sign with distinct persistent visual structures, read from `regionStates`, live-updated from store changes without duplicate display objects.
- Added physical gate renderer for every exit. Existing exit IDs/destinations/unlock rules unchanged.
- Removed unreferenced legacy `storyPropTextures.ts`; it had no importers and blocked prop-union expansion.

## Per-region result

| Region | Biome art | Wildlife | Collectible | Consequence |
|---|---|---|---|---|
| Greenhaven Village | palms, banana, bamboo, gardens, hay, reeds, carts/planters | butterfly, village bird | notice, compass, moss, well memory | official report / community mobilization / evidence team |
| Whispering Woods | bamboo, banana, ancient trees, vines, ferns, moss | deer, canopy bird, frog | woods logbook | restored wildlife corridor |
| Silverstream River | waterfalls, reeds, palms, riverbank detail | fish, water bird | river gauge | citizen monitoring / river filter |
| Emberfield Town | carts, bins, planters, chairs/tables, market detail | market cat, sparrow | local seed | compost center / incineration |
| Sunpeak Highlands | pine forest, cloud/mist, mountain-market detail | eagle, rock hare | energy plan | community / private solar |
| Forgotten Sanctuary | ancient trees, pillars, ruined walls, stones, waterfall/mist | firefly, valley deer | memory stone | cooperation ring / single-leader monument |

## Persistence and gameplay safety

- `collectedItemIds` stays save-authoritative. Scene skips collected models at creation, target resolution skips them, and live store subscription removes them after save.
- Duplicate collection does not replay effects or add duplicate IDs.
- Consequences resolve from `regionStates` first, with current legacy fallback untouched in `worldEffectMapping.ts`.
- Wildlife has no physics/collision body. Map collision and A* keep logical-world truth.
- Mission Mode source untouched.

## Tests run

| Command | Actual result |
|---|---|
| `npm run typecheck` | passed |
| `npm run lint` | passed |
| `npm test` | passed: 65 files, 494 tests |
| `npm run build` | passed; Vite warned main chunk exceeds 1600 kB |
| `npx vitest run tests/unit/storyWorldExpansion.test.ts` | passed: 7 tests |

New test file: `tests/unit/storyWorldExpansion.test.ts` validates all item visual mappings, document coverage, all-region deterministic wildlife, all choice-consequence art states, physical gates, valid/new/duplicate collection outcomes, and normalized save persistence.

## Browser QA actually run

- Browser smoke test at **1366×768**.
- Started fresh Story Mode slot, closed intro dialogue, confirmed Greenhaven renders with isometric world, biome props, physical exit gate, route, HUD, and virtual controls.
- Moved player through canvas controls.
- Picked up **Kompas Tua**; collection count changed `0 → 1`, toast displayed, physical compass disappeared.
- Screenshot artifacts: `qa-greenhaven-1366x768.png`, `qa-collect-companion.png`, `qa-west2.png`.

## Known issues

- Browser smoke QA only covered 1366×768. Remaining requested viewport matrix needs manual/browser pass.
- Production build passes with pre-existing large main-chunk warning.
- Browser smoke did not manually open notice viewer; unit coverage confirms document registry/content and integration uses explicit viewer flow.
