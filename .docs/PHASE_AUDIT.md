# ECOQUEST — Phase Audit (Phase 0–7)

Audit terbaru: 5 Desember 2026 (Phase 6.6–7). Product docs read-only; tidak diedit.

## Baseline

- Branch: `main`
- Baseline SHA: `52456b264a0f576cc5dfc445d178776251bc419a`
- Remote: `origin https://github.com/KiandrAHD/ecoquest.git`
- Dependencies: `package.json` + `package-lock.json`; React 19.3.1, TypeScript 5.8.3, Vite 8.4.0, Phaser 4.2.1, Zustand 5.1.0, Vitest 5.1.2.
- Product docs: 7 markdown files under `.ECOQUEST_Project_Documentation/`, read-only.

## Quality gates (5 Desember 2026)

- `npm run typecheck` pass.
- `npm run lint` pass.
- `npm run test` **33 files / 238 tests** pass.
- `npm run build` pass. Chunk produksi: `GameCanvas` 1,451.40 kB / 383.21 kB gzip; `index` 466.35 kB / 136.25 kB gzip; CSS 69.74 kB / 12.65 kB gzip.
- Baseline sesi ini sebelum perubahan: 29 files / 209 tests. Penambahan menjadi 217 berasal dari regresi baru (locked-mission guard, reconciler frontier, decision lock).
- Remote CI belum pernah dijalankan; workflow baru dibuat, belum ada run hijau di GitHub.

## Phase findings

### Phase 0 — Product Foundation
Status: `[/]`

Evidence: product docs exist and were read; `.docs` engineering documentation exists. Formal stakeholder sign-off absent. No product doc changed.

### Phase 1 — Technical Spike
Status: `[x]`

Evidence: `src/game/components/GameCanvas.tsx`, typed bridge under `src/game/bridge/`, lazy screens in `src/app/App.tsx`; `tests/integration/gameCanvas.test.tsx`, `tests/unit/eventBridge.test.ts`. Browser landing, menu, world map render verified; 28-screenshot run reported no console errors.

### Phase 2 — Core Game Foundation
Status: `[/]`

Evidence: `src/engine/simulation.ts`, `src/services/storage/gameSave.ts`, `src/stores/gameStore.ts`, navigation system, `tests/unit/phase2.test.ts`, persistence, navigation, and migration tests. Browser World Map and Mission 01 world render verified; live movement verified through camera scroll change `[441, 372]` → `[569, 372]`. Auto-walk recovery defect from the earlier audit was fixed in `43e536d`. Save schema v6 normalization/migration covered by tests; the progression reconciler now re-locks any unfinished chapter past the frontier.

### Phase 3 — Vertical Slice Mission 01
Status: `[/]`

Source: `src/data/missionDefinitions.ts`, `src/features/missions/GamePrototype.tsx`, `LearningPanel`, `MiniGamePanel`, `DecisionPanel`, `MissionTransitionOverlay`, `JournalDialog`.

Tests: `tests/unit/completion.test.ts`, `tests/unit/missionFlow.test.ts`, `tests/unit/lockedMissionGuards.test.ts`, `tests/integration/decisionPanel.test.tsx`, `tests/integration/journalInput.test.tsx` pass.

Browser evidence: `.docs/playtesting/evidence/18-mission01-briefing.png`; pre-test and game briefing observed. A single fresh Mission 01 → City Report playthrough has not been recorded end to end.

### Phase 4 — Six Missions / Six Districts
Status: `[/]`

Source: mission data for `save-our-river`, `zero-waste-neighborhood`, `clean-water-lessons`, `grow-the-green`, `power-the-future`, `circular-city`; district registry; transitions; City Report and three deterministic endings.

Tests: `missionWorldRegistry`, `completion`, `replayMission`, `energyQuestGuidance`, `questRoute`, `campaignExpansion`, `lockedMissionGuards`, `decisions` pass. Fresh sequential browser run through all six chapters remains pending. Browser visual QA confirms all six district mission pages render the real mission UI (no world-map fallback).

### Phase 5 — Education and Assessment
Status: `[/]`

Source: `src/data/assessment.ts`, `src/engine/assessment.ts`, `src/features/education/AssessmentForm.tsx`, `LearningReport.tsx`, storage normalization.

Tests: assessment, assessment storage, education flow pass. Browser: real pre-test UI submitted 11 actual answers; stored answer map showed 10 correct + 1 incorrect, rendered `91/100`, feedback and source links. Evidence `.docs/playtesting/evidence/17-pretest-verified.png`. Post-test/report current-build browser verification remains pending.

### Phase 6 — QA and Playtesting
Status: `[/]`

Automated gate pass: 30 files / 217 tests. Content audit fixed Indonesian typos, foreign-character contamination, and an assessment option that produced an ungrammatical sentence. Accessibility work this session: interactive cards expose `role="button"` with Enter/Space activation; learning/dialogue/mini-game/decision overlays share `useDialogFocusTrap`; compact D-pad targets raised to 44×44 CSS px with pointer capture. Desktop browser QA partial; full viewport matrix, assistive-technology audit, and runtime performance profiling pending. Human learner cohort blocked; `.docs/playtesting/RESULTS.md` stays pending with no fabricated data.

### Phase 7 — CI and Release Preparation
Status: `[/]`

Evidence: `.github/workflows/ci.yml` runs `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` on push and pull request, uploading `dist` as an artifact. Release docs: `.docs/RELEASE_CHECKLIST.md`, `.docs/RELEASE_NOTES.md`, `.docs/KNOWN_ISSUES.md`, `.docs/PRODUCTION_DEPLOYMENT.md`. No remote run observed, no deployment performed, no authorization granted.

### Phase 8 — Accessibility, Onboarding and Mobile UX
Status: `[/]`

Deliverables implemented: main-menu "Cara Bermain" with an honest video fallback + recording spec, a persisted 7-step interactive tutorial driven by real bridge events, analog joystick + contextual interact button + HUD hint, tap-to-move on the existing A*, and clearer objective guidance. New persistence key `ecoquest.onboarding.v1` (schema v1, revision-gated) — campaign/settings/journal keys unchanged. Automated gate: 38 files / 273 tests pass, lint/typecheck/build pass. New tests: `tutorialFlow` (7), `tapToMove` (5), `mobileControls` (7), `phase8ResponsiveAccessibility` (10), `phase8HowToPlay` (6). Docs: `.docs/phase-8/*`. **Not verified:** production-browser walkthrough, real devices, screen readers, contrast/FPS, human playtest, and remote push of the last six commits (DNS failure). See `.docs/phase-8/PHASE_8_FINAL_REPORT.md`.

## Bug register

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| BUG-01 | Critical | Phaser keyboard capture swallowed journal characters | FIXED before audit | `keyboardFocusGuard.ts`, journal tests, prior evidence |
| BUG-02 | Critical | Completed mission replay unavailable | FIXED before audit | `replayMission.test.ts`, prior evidence |
| BUG-03 | High | Transition overlay replay re-arm | FIXED before audit | overlay logic, prior evidence |
| BUG-04 | High | Journal close hid unmet completion requirements | FIXED `cb5dfec` | six journal integration tests; evaluator-based feedback |
| BUG-05 | High | Auto-walk could remain blocked while `targetPoint` stayed active | FIXED `43e536d` | WorldScene recovery logic; targeted tests pass |
| BUG-06 | High | Store mutators advanced a locked mission (discovery, learning, mini-game, reflection) and settlement could complete a later chapter out of order | FIXED this session | `lockedMissionGuards.test.ts` (6 tests), `decisions.test.ts` locked-decision test |
| BUG-07 | Medium | Save reconciler left out-of-order `available`/`in-progress` chapters untouched past the frontier | FIXED this session | `campaignExpansion.test.ts` forged-frontier test; reconciler re-locks past frontier |
| BUG-08 | Medium | Visual-QA harness imported a second Zustand module instance, so locked-mission screenshots fell back to the world map | FIXED this session | dev-only `makeAllMissionsAvailableForVisualQa`; rerun captures show six real mission pages |
| BUG-09 | Low | Content typos: `sunggai`, Chinese `种子`, `vegetation`, `lintar`, `Pemasar`, `karena Ya, karena`, and composting described as fermentation | FIXED this session | `src/data/{missionDefinitions,miniGameDefinitions,story,assessment}.ts` |
| BUG-10 | Medium | Gameplay overlays set focus but did not trap Tab; compact D-pad targets were 36×36 px; interactive cards were non-semantic divs | FIXED earlier session | `useDialogFocusTrap.ts`, `VirtualController.tsx`, `Card.tsx`; lint/typecheck/tests pass, manual AT verification pending |
| BUG-11 | High | Pause, briefing, mission-complete, next-mission, finale, and city-report dialogs claimed `aria-modal="true"` without trapping or restoring focus | FIXED this session | `useDialogFocusTrap` wired into six dialogs; gates pass; AT verification pending |
| BUG-12 | High | Virtual D-pad and interact button were pointer-only; keyboard activation did nothing | FIXED this session | `VirtualController` keyboard press path with synthetic pointer id; `InteractButton` uses `onClick` |
| BUG-13 | Medium | `DistrictMissionCard` nested a real button inside `role="button"` | FIXED this session | card is a plain surface; CTA button is the sole control |
| BUG-14 | Medium | Viewport meta lacked `viewport-fit=cover`, so existing safe-area insets resolved to 0 on notched devices | FIXED this session | `index.html` |
| BUG-15 | Low | Toast dismiss and toggle switch hit areas were 32 px; `ProgressBar` had no `aria-valuetext` | FIXED this session | `EcoToast`, `Toggle`, `ProgressBar`, `Modal` |

## Remaining gaps

1. Complete one fresh browser playthrough: landing → pre-test → six missions → post-test → Learning Report → City Report/ending.
2. Full viewport matrix and real touch-device verification at current commit.
3. Accessibility verification with NVDA/VoiceOver/TalkBack, keyboard-only pass, and measured contrast (focus traps added, unverified with AT).
4. Runtime performance measurement (FPS, memory, throttled network) and bundle-budget enforcement in CI.
5. Remote CI green run after push.
6. Run 5–10 real learner playtest; currently blocked, no fabricated results.
7. Phase 7 deployment and competition video remain unauthorized / out of scope.

QA artefacts for these gaps: `.docs/qa/` and `.docs/playtesting/`.

## Phase 8 additions to the gap list

8. Push the Phase 8 commits `9a99f93`, `6c001af`, `eb885c5`, `83ad104`, `25b2d4e`, and the docs commit to `origin/main` once DNS resolves (`git push origin main`).
9. Browser walkthrough of the interactive tutorial + tap-to-move on the production build.
10. Real-device joystick/tap verification and measured mobile FPS.
11. Screen-reader, 200% zoom, forced-colors, and axe/Lighthouse contrast checks for the new controls.
12. Record the tutorial video per `.docs/phase-8/VIDEO_TUTORIAL_SPECIFICATION.md` (currently a spec, `TUTORIAL_VIDEO.available === false`).
13. Execute `.docs/phase-8/USER_ACCEPTANCE_TEST.md` with a brand-new human player.
