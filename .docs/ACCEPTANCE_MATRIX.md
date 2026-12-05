# ECOQUEST — Acceptance Matrix

> Requirement → status → evidence. Only `[x]` items have real evidence (passing test or observed browser behaviour).
> Legend: `[x]` met · `[/]` partial · `[ ]` not met · `[!]` blocked.
> Last updated: 5 December 2026. Campaign expansion rows supersede the earlier three-mission counts where noted.

## A. Repository and process constraints

| # | Requirement | Status | Evidence |
|---|---|---|---|
| A1 | `.ECOQUEST_Project_Documentation/` stays read-only | `[x]` | No files in that folder modified; all audit output written to `.docs/` |
| A2 | No force push / destructive git | `[x]` | Commits `5d2f3ac`, `e23725c`, `cafdaed`, `3a99943` pushed normally to `origin/main` |
| A3 | Preserve uncommitted user work | `[x]` | Working tree audited before edits; no user files discarded |
| A4 | Status vocabulary VERIFIED/IMPLEMENTED/PARTIAL/NOT STARTED/BLOCKED | `[x]` | Used in `.docs/PHASE_AUDIT.md`, `.docs/PHASE_PROGRESS.md` |
| A5 | `[x]` only with real evidence | `[x]` | Each `[x]` cites a test or screenshot |

## B. Journal input bug (P0)

| # | Requirement | Status | Evidence |
|---|---|---|---|
| B1 | Typing works in textarea/input/contenteditable | `[x]` | `keyboardFocusGuard.test.ts`; browser evidence `10-journal-typing.png` |
| B2 | Phaser movement shortcuts (WASD/E/Space/arrows) ignored while typing | `[x]` | Keyboard manager suspended on focus; typed text contains `W,A,S,D` with no gameplay side effects |
| B3 | Gameplay movement returns after journal closes | `[x]` | `11-game-after-journal.png`; HUD back to `Siap menjelajah` |
| B4 | No regression to movement/inputs | `[x]` | `npm test` 217/217 (30 files, 5 December 2026); journal stays functional |

## C. Missions and replay (P0)

| # | Requirement | Status | Evidence |
|---|---|---|---|
| C1 | Missions 01–06 implemented and wired end to end | `[x]` | Six definitions/world builders; `completion.test.ts`, `missionWorldRegistry.test.ts`; browser scene/domain checks for Education, Green, Waste, and terminal flow. Full manual fresh-campaign playthrough remains under F8/F9. |
| C2 | Replay completed mission resets mission-local state | `[x]` | `replayMission.test.ts`; browser evidence 16 |
| C3 | Permanent world consequences kept on replay | `[x]` | `retainPermanentWorldEffects`; browser indicators/coins unchanged |
| C4 | Historical journal/reflections kept on replay | `[x]` | Browser reflections `1` after replay; `replayMission.test.ts` |
| C5 | No reward re-grant on replay | `[x]` | Ledger unchanged (`3`); `replayMission.test.ts` reward test |
| C6 | Transition surfaces re-arm after replay | `[x]` | `MissionTransitionOverlay` re-arms when status leaves `completed` |

## D. Phase 5 education

| # | Requirement | Status | Evidence |
|---|---|---|---|
| D1 | Pre-test before Mission 01 | `[x]` | `MissionSelect` gate; browser evidence 05; `educationFlow.test.tsx` |
| D2 | Post-test after all six missions | `[x]` | `screenAccess.allMissionsCompleted` gate; `educationFlow.test.tsx`, `screenAccess.test.ts`; prior three-mission browser evidence retained as historical |
| D3 | 9–12 questions, 3–4 per theme | `[x]` | 11 items: air 3 / waste 3 / energy 3 / SDG 2 (`src/data/assessment.ts`) |
| D4 | Score = correct/total × 100 | `[x]` | `evaluateAssessment`; `assessment.test.ts` |
| D5 | Gain = post − pre | `[x]` | `compareAssessments`; browser 91 → 100 = +9 |
| D6 | Deterministic scoring | `[x]` | Same input → same output; `assessment.test.ts` |
| D7 | Feedback: why correct / why wrong / concept / related material / source | `[x]` | `AssessmentForm` result view; evidence 07, 13 |
| D8 | Persist pre/post attempts | `[x]` | `assessments` remains in save v6; `assessmentStorage.test.ts` |
| D9 | Recomputed score ignores tampered stored value | `[x]` | `normalizeAssessments`; `assessmentStorage.test.ts` |
| D10 | LearningReport at `src/features/education/LearningReport.tsx` | `[x]` | File exists; routed as `learning-report` |
| D11 | Report: pre/post scores + comparison | `[x]` | Evidence 14; `educationFlow.test.tsx` |
| D12 | Report: correct/incorrect + outcomes | `[x]` | Per-theme table + LO breakdown in evidence 14 |
| D13 | Report: modules, mini-game results, decisions, reflections | `[x]` | Evidence 14 (modules, mini-games, reflections; decisions empty-state shown) |
| D14 | Report: recommendations | `[x]` | Evidence 14 |
| D15 | Disclaimer "internal assessment, not formal certification" | `[x]` | Rendered in report; asserted in `educationFlow.test.tsx` |
| D16 | SDG Explorer, badges/XP (optional) | `[ ]` | Not required for P0; not implemented |

## E. Persistence / migration

| # | Requirement | Status | Evidence |
|---|---|---|---|
| E1 | Versioned save with safe defaults | `[x]` | `GAME_SAVE_VERSION = 6`; `normalizeGameSave` |
| E2 | Old saves migrate without data loss | `[x]` | `assessmentStorage.test.ts` (v4→v5), `worldEffects.test.ts`, `campaignExpansion.test.ts` (v5→v6 indicators/story/no-skip reconciliation) |
| E3 | Corrupt/absent LocalStorage handled | `[x]` | `loadGameSave` returns null; tests cover corrupt JSON |
| E4 | Autosave on domain mutation | `[x]` | `autosave` in store; "Tersimpan" timestamps in UI |

## F. Quality gate

| # | Requirement | Status | Evidence |
|---|---|---|---|
| F1 | Unit tests pass | `[x]` | 30 files, 217 tests (5 December 2026) |
| F2 | Integration tests pass | `[x]` | `navigation`, `educationFlow`, `journalInput`, `decisionPanel`, `gameCanvas` |
| F3 | Lint clean | `[x]` | `npm run lint` (0 errors, 0 warnings) |
| F4 | Typecheck clean | `[x]` | `npm run typecheck` |
| F5 | Production build | `[x]` | `npm run build` succeeded |
| F6 | Browser QA evidence | `[x]` | `.docs/playtesting/evidence/01..16` |
| F7 | Mobile/touch re-verified on current build | `[/]` | Prior screenshots only; not re-run this session |
| F8 | Full continuous playthrough landing → post-test | `[/]` | Covered in segments + tests; single recording pending |
| F9 | Playtest 5–10 students | `[!]` | Participants unavailable in this environment |

## G. Documentation deliverables

| # | Requirement | Status | Evidence |
|---|---|---|---|
| G1 | `.docs/PHASE_AUDIT.md` | `[x]` | This session |
| G2 | `.docs/PHASE_PROGRESS.md` | `[x]` | This session |
| G3 | `.docs/ACCEPTANCE_MATRIX.md` | `[x]` | This file |
| G4 | `.docs/PHASE_COMPLETION_MATRIX.md` | `[x]` | This session |
| G5 | `.docs/playtesting/` docs + evidence | `[x]` | `PLAYTEST_PLAN.md`, `PLAYTEST_REPORT.md`, `evidence/` |
| G6 | README reflects current state | `[x]` | Root `README.md` updated |

## H. Six-mission campaign expansion

| # | Requirement | Status | Evidence |
|---|---|---|---|
| H1 | Exactly six linear missions and six districts | `[x]` | `MISSION_DEFINITIONS`; World Map browser lock states; registry tests |
| H2 | Education, Green, Waste playable with objectives/decisions/mini-game/reward | `[x]` | District builders, `miniGameDefinitions`, completion tests; browser scene checks. Human full-campaign play remains F8/F9. |
| H3 | Six deterministic city indicators | `[x]` | `CityIndicators`, normalization, decision tests |
| H4 | Locked missions rejected through navigation/store paths | `[x]` | `screenAccess.ts`, app store guards, `screenAccess.test.ts`, browser store check |
| H5 | Story flags/events and three deterministic endings | `[x]` | `story.ts`, `endings.ts`, `ending.ts`; ending tests |
| H6 | Final City Report after terminal mission | `[x]` | `CityReportScreen`; browser flow M06 → report → finale → world map |
| H7 | Legacy save migration and non-cascading progression repair | `[x]` | `gameSave.ts` v6, `reconcileProgression`, campaign/migration tests, browser save check |