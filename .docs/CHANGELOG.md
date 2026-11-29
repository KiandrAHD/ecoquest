# Changelog

## P0 Mission Systems — 2026-11-29

### Added

- Active objective selector, deterministic grid A*, route planner, golden path, chevron, beacon, and responsive HUD objective guidance.
- Declarative world consequences with stable collision anchors, idempotent registry/hydration, persisted `worldState`, replay-safe permanent effects, and NPC reaction copy.
- Declarative matching mini-game per mission (`miniGameDefinitions`), deterministic scoring engine, persisted attempts/best score/pass, and a fullscreen-safe `MiniGamePanel`.
- Mission reflection authoring in the Journal dialog, feeding the completion gate.
- Completion evaluator for required objectives, learning, decision, mini-game, and reflection.
- Exactly-once completion ledger and reward handling; old saves migrate without duplicate reward.
- Mission Complete, Next Mission Intro countdown/defer, and Mission 03 finale overlays inside `GameplayStage` fullscreen root.
- Shared mission world registry and playable Market/Energy districts.
- Unit coverage for navigation, world effects, registry, completion, migration, and reward idempotency.

### Verification

- `npm run lint` pass.
- `npm run typecheck` pass.
- `npm run test` pass: 12 test files, 76 tests.
- `npm run build` pass.

### Browser QA

- Pending manual Chrome verification: golden path, hydrated Phaser effects, fullscreen-preserving transition, Market/Energy playability, and reduced-motion behavior.
