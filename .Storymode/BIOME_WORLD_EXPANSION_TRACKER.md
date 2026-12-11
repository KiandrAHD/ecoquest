# Biome World Expansion Tracker

**Baseline:** `415ad95`  
**Implementation:** `39c78c9`  
**Push:** `origin/main` updated (`415ad95..39c78c9`).

| Phase | Status | Result |
|---|---|---|
| 0 Audit | Done | `BIOME_WORLD_EXPANSION_AUDIT.md` |
| 1 Visual foundation | Done | New biome prop system, renderer, collectible art, wildlife renderer |
| 2 Greenhaven | Done | Farmland detail, physical notice/compass/moss/well collectibles, visible gate |
| 3 Whispering Woods | Done | Rainforest detail, wildlife, restored-corridor consequence |
| 4 Silverstream River | Done | Riverland detail, fish/heron, monitoring/filter consequences |
| 5 Emberfield | Done | Townland detail, cat/sparrow, compost/incineration consequences |
| 6 Sunpeak | Done | Highland detail, eagle/hare, solar ownership consequences |
| 7 Forgotten Sanctuary | Done | Ancient ruins, firefly/deer, cooperation/leader consequences |
| 8 Persistence | Done | Save-backed item removal, duplicate rejection, live `regionStates` rebuild |
| 9 QA/report | Done | Typecheck, lint, 494-test suite, production build, browser smoke QA |

## Explicit non-goals

- Mission Mode files and rules untouched.
- Story projection, collision, A*, exits, destination IDs, unlock rules, quest data, rewards and save schema unchanged.
- `storyPropTextures.ts` removed: dead renderer had no importers and forced duplicate prop registry maintenance.
