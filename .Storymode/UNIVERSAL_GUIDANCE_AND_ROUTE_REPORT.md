# Universal Guidance and Route Report

## Scope

Story Mode guidance audited across six regions. Mission Mode files and semantics remain unchanged.

## Guidance system audit

Before change, `StoryHud` showed quest descriptions and generic route hints. Navigation resolved NPCs, interactables, landmarks, discovery zones, and exits, but collectible objectives used collectible IDs that did not match map interactable IDs. Choice objectives had no physical target, and region completion guidance was mixed into generic idle copy.

Added `src/data/story-mode/objectiveGuidance.ts`, a single data-driven registry for every quest objective. Quest definitions remain source of quest content; guidance adds player-facing Indonesian instruction, hint, target type, arrival message, completion feedback, next step, and recovery text.

## Objective-to-target mapping

| Region | Main quest objectives | Physical target / dialogue target |
|---|---|---|
| Greenhaven Village | `talk-aruna`, `clue-silt`, `clue-foam`, `talk-rangga`, `choose-plan` | Aruna, `clue-river-silt`, `clue-river-foam`, Pak Rangga, Pak Rangga conversation |
| Whispering Woods | `talk-nara`, `inspect-sick-tree`, `reach-grove` | Nara, `woods-sick-tree`, `woods-hidden-grove` |
| Silverstream River | `talk-sari`, `sample-upstream`, `sample-downstream`, `choose-river` | Dr. Sari, two sampling points, Dr. Sari conversation |
| Emberfield Town | `talk-suri`, `interact-sorting`, `choose-emberfield` | Bu Suri, sorting facility, sorting conversation |
| Sunpeak Highlands | `talk-bayu`, `inspect-panels`, `choose-sunpeak` | Bayu, solar panel site, panel-site conversation |
| Forgotten Sanctuary | `reach-sanctuary`, `talk-keeper`, `choose-vision` | Heart of Valley, Guardian, Guardian conversation |

Side/discovery objectives also have guidance and physical mappings.

## Fixes

- Collectible objectives now resolve `collectibleId` to real map interactables.
- Already-collected items no longer remain navigation targets.
- Choice objectives route to their real conversation target when authored with `talkToTargetId`; no fake route for unsupported dialogue-only steps.
- Main objective guidance uses specific Indonesian action verbs and interaction keys.
- Arrival messages replace vague route status.
- Unreachable targets show authored recovery hints and never draw a misleading line.
- Region completion panel shows completion result, next region, reason, exit label, coordinate-derived direction, and travel instruction.
- Exit route is drawn only after the region main quest is complete and exit prerequisites are satisfied.
- Transition navigation uses revision and region validation, clears on region change, and does not get rejected as a stale quest objective.
- Story world revalidates both objective routes and transition routes against current state.
- `validateStoryContent` now rejects missing objective guidance.

## Route behavior

Existing Story Mode A* and shared collision model retained. Routes use `makeTileWalkable`, which shares collision geometry with player movement. Phaser renders warm gold route, waypoint arrows, pulsing destination pin, arrival pulse, and no route for unreachable destinations. Reduced motion already suppresses route tween animation.

## HUD and minimap

`StoryHud` now presents instruction, arrival action, current target, region-completion state, next destination, reason, and exit action. `StoryMinimap` continues to show player, active target, exits, blockers, water, and bridges from authoritative map data.

## Validation

Added `tests/unit/storyObjectiveGuidance.test.ts` covering:

- all objective IDs have guidance;
- guidance has actionable copy;
- target type mapping;
- completion feedback;
- target resolution for all physical objectives;
- collectible resolution and cleanup;
- choice conversation targets;
- spawn-to-target route reachability;
- completed objective cleanup;
- six-region order and transition metadata;
- exit route reachability and prerequisites;
- sanctuary termination.

## Test results

- `npm run typecheck`: passed (`tsc -b`, no output).
- Targeted Story tests: passed, 5 files / 38 tests.
- `npm test`: passed — 60 files / 448 tests (baseline was 59 files / 432 tests; +1 file, +16 tests).
- `npm run lint`: passed (`eslint .`, no errors or warnings).
- `npm run build`: passed (204 modules transformed; pre-existing chunk-size warning only).

The one lint warning introduced during development (unstable `regionTransition` dependency) was fixed by memoizing it before the final verification run.

## Browser and visual QA

No browser automation or rendered screenshot inspection was performed in this session. Runtime route rendering is covered by existing scene lifecycle tests and new data/route tests. Desktop/mobile visual verification remains pending.

## Mission Mode regression

No Mission Mode source was changed. Shared Story bridge and store boundaries remain isolated. Full test suite includes existing Mission Mode regression coverage.

## Commits

| SHA | Message |
|---|---|
| `f5ffcd4` | `feat(story-mode): add universal objective guidance` |
| `d7e5548` | `fix(story-mode): connect every mandatory objective to valid navigation` |
| `cbf5131` | `feat(story-mode): improve region transition routes and instructions` |
| `cadbf05` | `test(story-mode): validate six-region navigation and progression` |
| pending | `fix(story-mode): clear stale objective guidance` (report update) |

Stale-guidance cleanup is enforced by code (revision checks, region mismatch clears, exit-prerequisite revalidation) and by the new tests rather than a separate source change.

## Remaining limitations

- No browser screenshot evidence yet.
- Dynamic NPC route updates use React player-tile updates; NPC movement target refresh can be improved if live NPC motion becomes a required navigation target.
- Region transition panel currently appears after main quest completion; locked exits remain explained through active objective hint rather than a separate locked-exit marker.
