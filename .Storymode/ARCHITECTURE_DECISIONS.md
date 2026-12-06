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

## Creative direction

**Working content direction:** Verdantia / Greenhaven Village prologue. Names remain content data, not architectural identifiers. Greenhaven uses painted-vector placeholder visuals labelled development placeholders until art direction approval. Educational framing emphasizes shared infrastructure, habitat, waste, and collective action; no single character is a simplistic villain.

## Non-goals

- No Mission Mode `WorldScene` conversion.
- No Mission quest engine reuse.
- No second simultaneous gameplay runtime.
- No new dependency unless later evidence proves it necessary.
- No claim that placeholder assets are production art.
