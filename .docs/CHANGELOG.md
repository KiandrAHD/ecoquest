# Changelog

## P0 Mission Systems — 2026-11-29

### Added

- Active objective selector, deterministic grid A*, route planner, golden path, chevron, beacon, and responsive HUD objective guidance.
- Unified walkability geometry for district map, collision, A*, safe spawn, auto-walk targets, and input-only stuck recovery; added deterministic safe-cell tests.
- Quest Guide moved under top-left HUD; controller/interact/prompt use separate bottom zones with fullscreen safe-area insets and compact mobile state.
- Reflection action opens validated Journal form; dev-only diagnostics shows evaluator missing requirements and transition ledger state.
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
- `npm run test` pass: 14 test files, 90 tests.
- `npm run build` pass.

### Browser QA

- Captured baseline Mission 02 reflection state: `.docs/visual-qa/09-mission-02-reflection-baseline.png`.
- Desktop/mobile end-to-end completion and Mission 03 transition still require manual evidence capture.
