# ECOQUEST — Phase Progress Log

> Rolling log of work completed against the roadmap. Newest session on top.

---

## Session — 5 December 2026 — Phase 6.6–6.9 + Phase 7 release preparation

**Branch:** `main` · **Gate:** lint pass · typecheck pass · test 217/217 (30 files) · build pass.

### Completed and verified

- Content audit of player-facing Indonesian data. Fixed: `sunggai`→`sungai`, Chinese `种子`→`benih`, `vegetation`→`tanaman`, `lintar`→`lintas`, `Pemasar`→`Kantor` (assessment context), an answer option that produced "karena Ya, karena…", and compost wording that presented fermentation as the only process.
- **Store-level campaign guard (BUG-06, High).** `recordDiscovery`, `completeLearning`, `submitMiniGame`, `addReflection`, `resetMission`, and `applyDecision` now refuse to mutate a chapter the player has not reached; settlement only finalizes the frontier chapter. Previously a stale event or direct call could complete Mission 05/06 out of order. Regression: `tests/unit/lockedMissionGuards.test.ts` (6) + a locked-decision test in `decisions.test.ts`.
- **Reconciler frontier repair (BUG-07, Medium).** `reconcileProgression` now re-locks every unfinished chapter past the first non-completed one, so a corrupt/legacy save cannot retain out-of-order access. Historically completed chapters are preserved. Regression in `campaignExpansion.test.ts`.
- **Visual-QA harness fix (BUG-08).** The harness imported `/src/stores/gameStore.ts` directly, creating a second Zustand instance, so locked-mission screenshots silently fell back to the World Map. Added a dev/preview-only `makeAllMissionsAvailableForVisualQa` handle using the app's own `@` module graph. Rerun: all six `13-district-mission-0*.png` captures are real mission pages (~102–110 KB each instead of ~343–345 KB world-map images).
- **Accessibility (BUG-10).** New `useDialogFocusTrap` shared by learning, dialogue, mini-game, and decision overlays (Tab trapped, focus restored only to connected elements). `Card` interactive surfaces expose `role="button"` with Enter/Space activation that ignores nested controls. Compact D-pad targets raised 36×36 → 44×44 CSS px, plus `setPointerCapture` so a finger leaving the button still releases movement.
- **CI.** `.github/workflows/ci.yml` uses the real `package.json` scripts (`npm ci`, `lint`, `typecheck`, `test`, `build`) on push/PR, with concurrency cancellation and a `dist` artifact.
- **Release docs.** `.docs/RELEASE_CHECKLIST.md`, `.docs/RELEASE_NOTES.md`, `.docs/KNOWN_ISSUES.md`, `.docs/PRODUCTION_DEPLOYMENT.md`.
- **Playtesting materials.** `.docs/playtesting/PLAYTEST_GUIDE.md`, `OBSERVATION_SHEET.md`, `FEEDBACK_QUESTIONNAIRE.md`, `PLAYTEST_REPORT_TEMPLATE.md`.
- Docs synchronized: `README.md`, `.docs/PHASE_AUDIT.md`, `.docs/PHASE_COMPLETION_MATRIX.md`.

### Not verified / pending

- No single fresh continuous browser run of landing → pre-test → six missions → post-test → Learning Report → City Report/ending.
- Full viewport matrix (360×640, 390×844, 768×1024, 1366×768, 1920×1080), real touch devices, screen-reader output, measured contrast, and runtime performance are not verified.
- Workflow has never run on GitHub; no remote CI evidence.
- Deployment not performed and not authorized.
- Human playtest 5–10 learners still BLOCKED; no results fabricated.

---

## Session — 5 December 2026 — Campaign expansion to 6 missions / 6 districts

**Branch:** `main` · **Gate:** lint pass · typecheck pass · test 149/149 (22 files) · build pass.

### Completed

- Expanded the campaign from 3 missions / 5 districts to **6 missions / 6 districts**, strictly linear: 01 Sungai → 02 Pasar → 03 Pendidikan → 04 Hijau → 05 Energi → 06 Sampah.
- Chapters 03 (Education) and 04 (Green) are now **real playable missions** with their own district art, hotspots, mini-game, decisions, and city consequences — no longer info-only hubs. Chapter 06 (Waste) is the final chapter (production chain, recycling line, material-recovery facility, circular-economy decisions).
- Old `power-the-future` keeps its historical id but moved to position 05, so a legacy save that completed it never loses energy progress.
- City condition is now **six named indicators** (`waterQuality`, `wasteManagement`, `environmentalAwareness`, `biodiversity`, `energyEfficiency`, `circularEconomy`). Legacy 4-key saves are remapped on load.
- **Save migration to v6**: indicator remap + non-cascading progression repair (`reconcileProgression`). A legacy save that completed missions 01–02 and the old energy finale now opens **only** Education (03), never skipping a chapter.
- **Story layer** (`src/data/story.ts`): six chapters, flag-driven events, single-source flag labels. **Endings** (`src/data/endings.ts` + `src/engine/ending.ts`): Sustainable / Balanced / Recovering, resolved deterministically from the six indicators and completed-mission count.
- **Final City Report** (`CityReportScreen`): six indicators with campaign deltas, applied decisions, story flags, per-chapter journey, and the resolved ending. Wired as a new stage between Mission 06 completion and the finale.
- **Access policy** (`src/app/screenAccess.ts`): locked missions are rejected in `navigate()` and `selectMission()`, not merely hidden — the post-test is likewise gated.
- Browser-verified: World Map (6 districts, correct lock states), locked-mission URL/store rejection, Education/Green/Waste worlds load (canvas + hotspots), and the full Mission 06 → City Report → Finale → World Map flow.

### Remaining

- Human playtesting (5–10 learners) still BLOCKED in this environment.

---

## Session — 4 December 2026

**Branch:** `main` · **Gate:** lint pass · typecheck pass · test 134/134 (20 files) · build pass.

### Completed

- Audited current baseline `52456b264a0f576cc5dfc445d178776251bc419a`; product docs read-only.
- Verified browser landing → menu → map → mission select → pre-test → Mission 01 briefing.
- Verified pre-test with 11 actual UI answers: 10 correct, 1 incorrect, score 91/100, persisted answer map, per-question feedback/source.
- Fixed Journal reflection behavior in `cb5dfec`: unmet requirements remain visible; no false completion claim. Added integration regression; 134 tests pass.
- Browser QA exposed blocked hotspot auto-walk. Fixed collision recovery in `43e536d`; targeted navigation tests and production build pass.
- Added browser-QA protocol, observation template, pending results file. No human playtest data invented.

### Remaining

- Fresh human completion of all six missions and post-test/report remains a playtest task; browser smoke flow reached Mission 06 → City Report → Finale → World Map.
- Mobile current-build QA, accessibility/performance evidence, learner cohort.

> Statuses: `VERIFIED` / `IMPLEMENTED` / `PARTIAL` / `NOT STARTED` / `BLOCKED`.
> Evidence lives in `.docs/PHASE_AUDIT.md` and `.docs/playtesting/`.

---

## Session — 30 November 2026

**Branch:** `main` · **Gate:** lint pass · typecheck pass · test 133/133 (20 files) · build pass.

### Baseline

- Repository clean at `2a5648c`.
- Audit found Phases 0–4 largely implemented, Phase 5 partial (no pre/post-test, no Learning Report), Phase 6 partial (no fresh browser evidence, README stale). See `.docs/PHASE_AUDIT.md`.

### Completed

#### P0 — Journal keyboard input (`5d2f3ac`)

- Added `src/game/input/keyboardFocusGuard.ts` (`isEditableElement`, `attachKeyboardFocusGuard`).
- `WorldScene.createInput()` suspends Phaser's keyboard manager while a textarea/input/contenteditable is focused, releases on blur.
- Tests: `tests/unit/keyboardFocusGuard.test.ts` (8), `tests/integration/journalInput.test.tsx` (5).
- Browser: typed `Warga desa sadar sampah dan menjaga sungai bersama.` into the journal; full text kept (evidence `10-journal-typing.png`).

#### P0 — Mission replay (`cafdaed`)

- `replayMission(missionId)` added to `src/stores/gameStore.ts`.
- Resets mission status → `in-progress`, objectives → `available`, removes that mission's mini-game, clears its briefing flag.
- Preserves completion ledger, Eco Coins, city indicators, applied decisions, journal/reflections, and permanent world effects.
- Wired into `MissionSelect` "Buka Lagi" and transition overlay re-arm logic.
- Tests: `tests/unit/replayMission.test.ts` (3).
- Browser: replaying Mission 01 left coins `150`, indicators unchanged, ledger `3`, reflections `1`; status `in-progress`, mini-game cleared (evidence `16-replay-mission01.png`).

#### P1 — Phase 5 education (`e23725c`, `3a99943`)

- Data: `src/data/assessment.ts` — pre-test and post-test, 11 items each; air 3 / waste 3 / energy 3 / SDG 2; stable IDs; same outcomes; post-test reworded and reordered.
- Engine: `src/engine/assessment.ts` — deterministic evaluation, category thresholds, per-question feedback, attempt creation, pre/post comparison (gain, per-theme, per-outcome).
- Domain/persistence: `AssessmentAttempt`, `AssessmentProgress`, `assessments` on `GameDomainState`, `GAME_SAVE_VERSION` 6, six-indicator normalization, story persistence, and answer-key score recomputation.
- Store: `submitAssessment(phase, answers)`.
- UI: `AssessmentForm`, `PreTest`, `PostTest`, `LearningReport`; new screens `pre-test`, `post-test`, `learning-report`; pre-test gates a brand-new player before Mission 01; finale offers the post-test.
- Tests: `assessment.test.ts`, `assessmentStorage.test.ts`, `educationFlow.test.tsx`.
- Browser: pre-test 91 → post-test 100 (+9), report renders scores, theme table, outcomes, modules, mini-games, reflections, SDG mapping, disclaimer (evidence 05–07, 12–14).

### Verification snapshot

```text
npm run lint      -> pass (0 errors, 0 warnings)
npm run typecheck -> pass
npm run test      -> 20 files, 133 tests passed
npm run build     -> pass (dist assets emitted)
```

### Current blocker

- Real user playtesting (5–10 students) unavailable in this environment → Phase 6 item `BLOCKED`.

### Next smallest actions

1. Capture one continuous desktop recording of Mission 01 → 02 → 03 → finale → post-test.
2. Re-verify mobile/touch on current build (390 px portrait).
3. Run Phase 7: production build deploy, incognito link test, 1–5 minute demo video, upload.

---

## Session — 29 November 2026 (prior, for context)

- P0 mission systems: objective selector, A* routing, golden path, world consequences, mini-games, completion evaluator with exactly-once reward, mission transitions, playable Market/Energy districts.
- Gate at that time: 14 files, 90 tests.
- See `.docs/CHANGELOG.md`.

---

## Roadmap status rollup

| Phase | Status |
|---|---|
| 0 — Product Foundation | VERIFIED |
| 1 — Technical Spike | VERIFIED |
| 2 — Core Game Foundation | VERIFIED |
| 3 — Vertical Slice (Mission 01) | VERIFIED implementation / PARTIAL fresh browser run |
| 4 — Three Missions | VERIFIED implementation / PARTIAL fresh browser run |
| 5 — Education & Assessment | VERIFIED |
| 6 — QA & Playtesting | PARTIAL (human playtest BLOCKED) |
| 6.5 — Campaign expansion (6 missions / 6 districts / endings) | VERIFIED implementation / PARTIAL fresh browser run |
| 6.6–6.9 — Docs sync, regression, QA, playtest materials | VERIFIED implementation·tests / PARTIAL QA matrix / playtest BLOCKED |
| 7 — Release Candidate & Submission | PARTIAL (CI + release docs prepared; no remote CI run, no deployment, not authorized) |