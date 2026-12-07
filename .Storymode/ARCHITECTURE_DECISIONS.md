# Story Mode Architecture Decisions

**Phase:** 0  
**Status:** Accepted for implementation against repository state on 2026-12-06.

| ID | Decision | Rationale |
|---|---|---|
| AD-01 | Story Mode uses new Story-specific IDs and `GameDomainState.storyMode`. | Protects `MissionId`, `DistrictId`, existing `story`, objectives, and campaign rules. |
| AD-02 | Story state/actions live in existing `useGameStore` as isolated namespace. | Repository uses one authoritative Zustand store and one atomic versioned save. A second persistence owner raises migration/consistency risk. |
| AD-03 | Save schema moves v6 to v7. Normalizer fills only missing/invalid Story Mode fields and retains all Mission fields. | Safe legacy migration with existing corruption recovery model. |
| AD-04 | Story reset replaces only `storyMode` with empty state and saves full state. | Must not clear Mission Mode. Mission reset retains Story Mode. Full reset remains explicit existing flow. |
| AD-05 | Story Mode uses `GameKind: "story"` with `StoryBootScene`, `StoryPreloadScene`, and `StoryWorldScene`. | Isolates top-down content from protected isometric `WorldScene`. |
| AD-06 | Follow existing Phaser lifecycle: one game per mounted canvas, destroyed on unmount; never mount Mission and Story gameplay canvases together. | Repository does not have one persistent app-owned Phaser game. Matching proven lifecycle is lower risk. |
| AD-07 | Starting world uses an orthogonal code-drawn Greenhaven placeholder map, explicit rectangle collision, foot-point depth sorting, and centralized geometry data. | No validated top-down asset/tilemap pipeline exists. Placeholder is visibly non-final and avoids mixing isometric Mission art. |
| AD-08 | Story input supports keyboard, bridge-driven virtual joystick, interaction, journal, and pause. Movement is normalized 8-direction vector movement. | Matches current mobile-control bridge conventions while retaining Story isolation. |
| AD-09 | Story bridge names begin `STORY_`; UI sends requests, domain/store validates effects and quest events. | Prevents collision with Mission payload meanings and direct UI progression grants. |
| AD-10 | Dialogue, quests, collectibles, cutscenes, regions, and ending rules are typed centralized data. Conditions/effects are discriminated unions. | Supports provisional names/content, validation, idempotence, and testing. |
| AD-11 | React owns Story HUD/dialogue/journal/pause/ending. Phaser owns real-time placement, movement, proximity, prompts, and camera. | Matches current React/Phaser separation and avoids per-frame React state changes. |
| AD-12 | Autosave occurs after committed Story transitions, checkpoint changes, collectible/discovery changes, and ending record. No position-per-frame writes. | Preserves save performance and recovery behavior. |
| AD-13 | Tests cover pure Story engine, legacy save migration, reset isolation, content validation, ending rules, and UI behavior. Full Mission baseline runs every major milestone. | Protects current product and proves independent Story behavior. |
| AD-14 | Region transitions are owned solely by the bridge/scene (`STORY_SET_REGION` → `scene.restart`); `GameCanvas` boots once per session with a captured boot region and is never recreated by a `regionId` prop change. | The previous dual mechanism (prop-driven recreation + scene restart) raced and leaked stale `Graphics` (the green-grid artifact). |
| AD-15 | The collision-debug overlay uses red/blue/cyan/white only — never green — and is reset/destroyed by `cleanupRun()` on every transition. | Green is indistinguishable from woodland foliage; a leaked overlay must be unmistakable and testable. |
| AD-16 | A region's main quest auto-starts on entry when prerequisites pass; quest events that cannot advance a live objective are not persisted. | Prevents the "no active mission" dead-end and permanently consumed triggers. |
| AD-17 | Region exits require an explicit E/Interact press with a labelled prompt; proximity alone never travels. | Safer recovery and clear textual feedback over surprise portals. |
| AD-18 | Region-completion guidance (next region, gate direction, pin target) is data-driven in `regionProgression.ts` with directions computed from exit coordinates. | No hardcoded compass text; the forward chain is validated. |
| AD-19 | `validateStoryProgression()` BFS-checks spawn→target reachability for every region against the authoritative collision model. | Content validity (ids) is necessary but not sufficient; reachability prevents sealed-off mandatory targets. |
| AD-20 | Choice consequences derive from canonical committed choice records into `regionStates`; flags remain legacy-save fallback only. | One data mapping drives persisted state and world labels. Replays are idempotent and old saves retain their visible consequence. |
| AD-21 | Story sprint remains scene-local: normalized move vector, clamped delta-time stamina, Shift hold desktop, pointer-held mobile control. | No diagonal speed exploit, no per-frame React input state, no Mission Mode event behavior change. |
| AD-22 | `StoryErrorBoundary` contains Story-only React render crashes with explicit retry/menu recovery; it never silently catches or reloads. | A bad portrait/content record cannot white-screen app or strand a player. |

## Creative direction

**Working content direction:** Verdantia / Greenhaven Village prologue. Names remain content data, not architectural identifiers. Greenhaven uses painted-vector placeholder visuals labelled development placeholders until art direction approval. Educational framing emphasizes shared infrastructure, habitat, waste, and collective action; no single character is a simplistic villain.

## Non-goals

- No Mission Mode `WorldScene` conversion.
- No Mission quest engine reuse.
- No second simultaneous gameplay runtime.
- No new dependency unless later evidence proves it necessary.
- No claim that placeholder assets are production art.
