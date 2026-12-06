# 11 — Implementation Roadmap

## Guiding strategy

Build a vertical slice before building a large world. Prove the scene lifecycle, movement, interaction, domain state, save isolation, and responsive controls in one small region. Expand content only after the foundation is stable.

## Phase 0 — Repository audit and design freeze

Deliverables:
- Repository architecture audit.
- Mission Mode protected-file list.
- Save schema and migration map.
- Story Mode technical proposal adapted to actual code.
- Approved art direction and naming decisions.
- Initial GDD and acceptance criteria review.

Exit criteria:
- No unresolved high-risk integration assumptions.
- Product owner approves provisional world/story direction or explicitly keeps it provisional.

## Phase 1 — Isolated foundation

Deliverables:
- Story Mode domain types.
- Story Mode store/state namespace.
- Story Mode content registry skeleton.
- Save initialization and migration plan.
- Mode selection integration without changing Mission Mode behavior.

Exit criteria:
- New Story Mode state can be created, loaded, reset independently.
- Mission Mode regression tests pass.

## Phase 2 — Top-down playable prototype

Deliverables:
- Story Mode scene.
- One test map.
- Player movement.
- Collision.
- Camera.
- Keyboard controls.
- Mobile controls or a validated mobile input abstraction.
- Scene transition and cleanup.

Exit criteria:
- Player can explore the test map without softlocks or scene leaks.

## Phase 3 — Interaction and narrative foundation

Deliverables:
- Interaction system.
- NPC registry.
- Dialogue engine.
- Dialogue UI.
- Choice handling.
- Story conditions and effects.

Exit criteria:
- Player can talk to an NPC, choose an option, and see a persisted consequence.

## Phase 4 — Quest and exploration systems

Deliverables:
- Main/side/discovery quest model.
- Quest tracker and journal.
- Collectible system.
- Discovery triggers.
- Region unlock conditions.

Exit criteria:
- A small quest chain can be completed, saved, and resumed.

## Phase 5 — Prologue vertical slice

Deliverables:
- Opening cutscene.
- Tutorial sequence.
- Starting region content.
- NPCs and first conflict.
- Main quest chain.
- At least one optional side quest.
- Collectibles and journal entries.
- Checkpoint and autosave.

Exit criteria:
- A new player can complete the prologue without developer assistance.

## Phase 6 — Narrative consequences and endings

Deliverables:
- Choice consequence matrix.
- Region/NPC state changes.
- Ending evaluator.
- Ending scenes and records.
- Replay/new-game behavior.

Exit criteria:
- Each ending is reachable through documented state and tested deterministically.

## Phase 7 — Expansion and polish

Deliverables:
- Additional regions and episodes.
- Additional quests and characters.
- Audio and visual polish.
- Performance optimization.
- Accessibility and responsive QA.
- Localization readiness.

Exit criteria:
- Content and technical quality meet release criteria.

## Commit policy

Use small, milestone-based commits. Suggested messages:
- `feat(story-mode): add isolated domain foundation`
- `feat(story-mode): add top-down world prototype`
- `feat(story-mode): add interaction and dialogue engine`
- `feat(story-mode): add quest and collectible systems`
- `feat(story-mode): implement prologue vertical slice`
- `test(story-mode): add save migration and mission regression coverage`

Do not create a commit if tests are known to fail unless the commit is explicitly a work-in-progress and the repository's workflow permits it. Never claim a commit was created unless the command succeeded.
