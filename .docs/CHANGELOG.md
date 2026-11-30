# Changelog

## Phase 5 + Phase 6 — 2026-11-30

### Added

- Pre-test dan post-test (11 soal: air 3, sampah 3, energi 3, SDG 2) dengan outcome yang sama; post-test menggunakan kalimat dan urutan berbeda (`src/data/assessment.ts`).
- Engine assessment deterministik: skor `correct/total × 100`, kategori transparan, feedback per soal, perbandingan pre/post (gain, per tema, per outcome) — `src/engine/assessment.ts`.
- Persistensi `assessments` pada save v5; skor selalu dihitung ulang dari kunci jawaban saat load.
- Store `submitAssessment(phase, answers)` dan `replayMission(missionId)`.
- Layar `PreTest`, `PostTest`, `LearningReport` dan form bersama `AssessmentForm`.
- Guard fokus keyboard (`src/game/input/keyboardFocusGuard.ts`) agar input jurnal tidak diblokir Phaser.
- Dokumen audit: `PHASE_AUDIT.md`, `PHASE_PROGRESS.md`, `ACCEPTANCE_MATRIX.md`, `PHASE_COMPLETION_MATRIX.md`, `playtesting/PLAYTEST_PLAN.md`, `playtesting/PLAYTEST_REPORT.md`.

### Fixed

- Journal typing (Critical): W/A/S/D/E/Space no longer `preventDefault`ed while a text field is focused.
- Mission replay (Critical): completed missions can be replayed; mission-local state resets, global state and ledger preserved.
- Completion overlay re-arms after a replay.
- `scrollIntoView` optional call for jsdom test stability.

### Verification

- `npm run lint` pass (0 errors, 0 warnings).
- `npm run typecheck` pass.
- `npm run test` pass: 20 test files, 133 tests.
- `npm run build` pass.

### Browser QA

- Evidence di `.docs/playtesting/evidence/01..16`.
- Pre-test 91 → post-test 100 (+9), Learning Report lengkap; replay misi 01 mempertahankan coins/indikator/ledger/refleksi.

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
