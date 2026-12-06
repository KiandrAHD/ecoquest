# 00 — Mandatory Rules for AI Agents

This document has the highest priority within the Story Mode documentation pack.

## 1. Mission Mode protection

Mission Mode is an existing, working game mode containing the current missions and progression. Treat it as a protected production feature.

An agent MUST:

- Preserve all existing Mission Mode behavior, mission content, controls, objective logic, rewards, unlock rules, save data, and completion records.
- Audit the actual repository before making assumptions about paths, APIs, framework versions, scene lifecycle, stores, and save schema.
- Prefer additive changes: new Story Mode modules, new data definitions, new store slice, new scenes, and isolated UI.
- Reuse only genuinely generic infrastructure after confirming it is not coupled to mission semantics.
- Add regression tests for Mission Mode wherever shared code is touched.
- Report every file changed and explain whether it can affect Mission Mode.

An agent MUST NOT:

- Rewrite or replace the existing mission world scene to make it serve Story Mode.
- convert mission definitions into Story Mode episodes, or use `MissionId` as a Story Mode identifier.
- Reuse or overwrite the existing mission narrative state for Story Mode.
- Change mission unlock conditions, mission completion logic, rewards, district progression, or player state semantics as a side effect.
- Delete, rename, move, or broadly refactor existing files without explicit necessity and a migration plan.
- introduce a second Phaser game instance if the existing application uses one shared game lifecycle.
- claim tests passed unless they were actually executed and their output inspected.

## 2. Mandatory repository audit

Before implementation, inspect and document:

1. Repository tree and package scripts.
2. Framework, TypeScript, Phaser, Zustand, routing, and test versions as actually installed.
3. Phaser initialization and destruction lifecycle.
4. Existing scenes and their responsibilities.
5. React ↔ Phaser event bridge.
6. Existing domain types and store boundaries.
7. Save schema, version, serialization, validation, and migration chain.
8. Current mission registry, mission IDs, unlock flow, objectives, and completion ledger.
9. Existing assets, tilemaps, animation pipeline, and audio service.
10. Existing tests, lint, typecheck, build, and CI workflows.

Do not rely on this documentation's proposed paths as proof that those paths already exist. The repository is authoritative for current implementation facts.

Create an audit report before coding. Include:
- Existing architecture discovered.
- Existing files that must remain untouched.
- Safe extension points.
- Potential coupling and risks.
- Proposed new files.
- Required regression tests.
- Unanswered design questions.

## 3. Change management

For each implementation task:

1. State the task and acceptance criteria.
2. Inspect relevant files and call sites.
3. Write a short implementation plan.
4. Implement the smallest coherent change.
5. Run targeted tests.
6. Run typecheck/lint/build where applicable.
7. Run relevant Mission Mode regression tests.
8. Inspect `git diff` for accidental changes.
9. Commit the completed milestone with a descriptive message.
10. Report commit hash, changed files, tests, and known limitations.

Do not combine unrelated refactors with Story Mode work.

## 4. Architecture boundaries

Use distinct concepts and identifiers:

- `MissionId` belongs to Mission Mode.
- `StoryEpisodeId`, `StoryRegionId`, `StoryQuestId`, `StoryCharacterId`, and `StoryCollectibleId` belong to Story Mode.
- Existing `state.story` must retain its current meaning if it is used by Mission Mode.
- Story Mode progression belongs in a separate state namespace, conceptually `state.storyMode`.
- Mission and Story Mode may share generic utilities, but not domain-specific progression rules.

## 5. Data-driven content

Dialogue, quests, characters, collectibles, cutscenes, regions, and ending rules should be represented as validated data definitions where practical. Avoid embedding all narrative content directly in Phaser scene classes or React components.

Content IDs must be stable and unique. Content references must be validated at startup or in tests.

## 6. Security and integrity

The client is not a trusted authority. Validate quest completion, item collection, choice effects, and progression transitions in the Story Mode domain layer. Do not let arbitrary UI events directly grant rewards or unlock content without checking the relevant conditions.

Never put API secrets in client-side Story Mode configuration.

## 7. Quality requirements

- No duplicate Phaser listeners or scene instances.
- No unhandled promise rejections from save operations.
- No double-triggered interaction or choice selection.
- No softlock caused by missing objective guidance.
- Keyboard and touch interactions must both be supported.
- Loading, error, pause, and resume states must be explicit.
- Story Mode reset must not reset Mission Mode.
- Mission Mode reset must not reset Story Mode unless the user explicitly chooses a full-game reset.

## 8. Required final report

Every milestone report must contain:
- Summary of implementation.
- Files added/modified/deleted.
- Mission Mode impact assessment.
- Tests run and actual outcomes.
- Manual QA performed and device sizes tested.
- Known issues and deferred work.
- Commit hash.
- Recommended next task.
