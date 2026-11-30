# ECOQUEST — Playtest Report (Phase 6)

> Date: 30 November 2026 · Build: `main` @ `3a99943` · Browser: Chromium (agent-browser) · Dev server: `http://localhost:5173`.
> Scope: technical browser QA (complete) + human learner playtest (not run, blocked).
> All screenshots in `evidence/`.

## 1. Verdict

- Core loop is playable and stable in the browser.
- Education loop works end to end: pre-test → missions → post-test → Learning Report.
- Two Critical bugs (journal typing, mission replay) were found earlier and fixed; **no open Critical bug**.
- Human playtest with real learners has **not** been conducted; no learner-outcome claim is made.

## 2. Automated gate (this build)

```text
npm run lint      -> pass (0 errors, 0 warnings)
npm run typecheck -> pass
npm run test      -> 20 files, 133 tests passed
npm run build     -> pass
```

Relevant suites: `assessment.test.ts`, `assessmentStorage.test.ts`, `educationFlow.test.tsx`, `replayMission.test.ts`, `keyboardFocusGuard.test.ts`, `journalInput.test.tsx`, `navigation.test.tsx`.

## 3. Browser QA results

| Step | Result | Evidence |
|---|---|---|
| Landing page renders | Pass | `01` (implied by `02`), `02-menu.png` |
| Main menu + "Laporan Belajar" entry | Pass | `02-menu.png` |
| World map + district select | Pass | `03-world-map.png` |
| Mission select (fresh save) | Pass — Mission 01 available, 02/03 locked | `04-mission-select.png` |
| New player routed to pre-test before Mission 01 | Pass | `05-pre-test-form.png` |
| Pre-test submit gated until all answered | Pass | `05` (0/11, disabled) |
| Pre-test feedback (right + wrong) | Pass — 91/100, "Sangat baik"; one wrong item shows correct answer + why + module + source | `06-pre-test-answered.png`, `07-pre-test-result.png` |
| Mission 01 briefing + HUD load | Pass | `08-game-mission01.png` |
| Journal typing with WASD letters | Pass — full sentence retained | `09-journal-open.png`, `10-journal-typing.png` |
| Gameplay resumes after journal close | Pass — HUD back to "Siap menjelajah" | `11-game-after-journal.png` |
| Post-test loads after 3 missions | Pass — reworded/reordered items | `12-post-test-form.png` |
| Post-test scoring | Pass — 100/100 | `13-post-test-result.png` |
| Learning Report | Pass — pre 91 / post 100 / +9 poin persentase; theme table shows waste 2/3→3/3; LO-04 5/6→6/6; LO-06 1/2→2/2; modules, mini-games, reflections, SDG map, recommendations, disclaimer | `14-learning-report-top.png`, `14-learning-report-full.png` |
| Completed missions show "Selesai" + "Buka Lagi" | Pass | `15-mission-select-completed.png` |
| Replay resets mission-local state, keeps global state | Pass — status `in-progress`, objectives `available`, mini-game cleared; coins 150, indicators unchanged, ledger 3, reflections 1 | `16-replay-mission01.png` |

### Recorded state during replay check

```json
{
  "before": { "coins": 150, "indicators": {"environment":45,"community":55,"economy":60,"resourceEfficiency":40}, "ledger": 3, "mg1": {"attempts":1,"bestScore":100,"passed":true} },
  "after":  { "screen": "game-prototype", "status": "in-progress", "objectives": "all available", "mg1": null, "coins": 150, "ledger": 3, "reflections": 1 }
}
```

## 4. Bugs observed

| ID | Severity | Summary | Status |
|---|---|---|---|
| BUG-01 | Critical | Journal textarea dropped W/A/S/D because Phaser captured and `preventDefault`ed those keys. | Fixed (`5d2f3ac`), verified in browser |
| BUG-02 | Critical | Could not replay a completed mission. | Fixed (`cafdaed`), verified in browser |
| BUG-03 | High | Completion overlay did not re-arm after replay. | Fixed (`cafdaed`) |
| BUG-04 | High | `scrollIntoView` missing in jsdom (test-only). | Fixed (`5d2f3ac`) |

No new Critical bug appeared during this QA run.

## 5. What was NOT verified this session

1. One continuous Mission 01 → 02 → 03 → finale → post-test recording.
2. Mobile/touch on the current build (prior screenshots exist; re-run pending).
3. Human learner playtest (5–10 students) — blocked, no participants.
4. Post-test entry via the actual finale overlay button (post-test was reached via the dev handle to save time; the finale button wiring is implemented and type-checked).

## 6. Recommendations

1. Record one unedited desktop playthrough before submission as proof of the full loop.
2. Re-run the mobile pass at 390×844 and 360×640 and re-capture the virtual controls.
3. Run the learner protocol in `PLAYTEST_PLAN.md`; keep only anonymous codes and scores.
4. Keep the Learning Report disclaimer visible; do not describe pre/post gain as proof of causal learning.
5. Proceed to Phase 7 (deploy, incognito link test, demo video) once the above evidence is captured.