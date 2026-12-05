# ECOQUEST — Playtest Plan (Phase 6)

> Purpose: verify the competition-MVP loop is understandable, stable, and honest about what it measures.
> This plan separates **technical browser QA** (done in this session) from **human learner playtesting** (pending a real cohort).

## 1. Scope

| Track | What | Status |
|---|---|---|
| Automated QA | unit + integration tests | Done - 217/217 (30 files, 5 December 2026) |
| Technical browser QA | drive the live app in Chromium, screenshot each stage | Done |
| Human learner playtest | 5–10 students, observe + collect pre/post + feedback | Pending (blocked) |

## 2. Technical browser QA procedure

Environment: `npm run dev`, Chromium via `agent-browser`, desktop viewport. Dev handle `window.__ECOQUEST__` used only to jump between screens that a URL router would normally expose; no gameplay values are fabricated for the pass/fail checks.

1. Landing → screenshot; CTA works.
2. Menu → screenshot; "Laporan Belajar" entry present.
3. World map → Screenshot; district select works.
4. Mission select → screenshot; locked/completed states correct.
5. New player opens Mission 01 → routed to **pre-test**.
6. Pre-test: submit disabled until all answered; answer 10 correct + 1 wrong; submit.
   - Expect score 10/11 → 91, category "Sangat baik".
   - Expect per-question why-right, why-wrong, concept, module, source.
7. Start Mission 01 → briefing → game HUD loads.
8. Open Journal → type a sentence containing `W A S D`.
   - Expect full text retained (regression test for BUG-01).
   - Save reflection, close, expect gameplay UI to resume.
9. Seed a completed 3-mission state (pre-test kept) → reload.
   - Open **post-test**; answer all correct → 100.
   - Open **Learning Report**; verify scores, gain, tables, outcomes, modules, mini-games, reflections, SDG map, recommendations, disclaimer.
10. Mission select → "Buka Lagi" on Mission 01.
    - Expect mission `in-progress`, objectives `available`, mini-game cleared.
    - Expect coins, indicators, completion ledger, reflections, permanent effects unchanged.
11. Keyboard: confirm WASD moves the character during gameplay (not during typing).
12. Reload at a progress point → expect autosave restores state.
13. Corrupt/empty LocalStorage → expect safe defaults, no crash (covered automatically).
14. Mobile 390×844 (prior evidence; re-run pending) → layout and virtual controls usable.

## 3. Human learner playtest protocol (pending)

**Participants:** 5–10 learners (target age band from GDD), first-time ECOQUEST players.

**Session (~45 min):**

1. Consent + brief intro (no PII collected beyond an anonymous code).
2. Pre-test (11 items) — note time and any confusion.
3. Play Mission 01 (and 02/03 if time allows), think-aloud.
4. Post-test (11 items).
5. Short interview: what did you learn, what was confusing, would you play again.

**Record per participant (anonymous):**

- anonymous code (never a name),
- pre score, post score, gain,
- time on task, missions completed,
- 2–3 verbatim quotes on clarity and learning,
- any bug with severity.

**Do not collect:** names, school IDs, emails, photos, or any identifying data.

## 4. Pass/fail thresholds

| Check | Pass |
|---|---|
| Critical bugs (cannot start / cannot finish / corrupt progress) | 0 |
| Pre/post scoring correctness | matches answer key 100% |
| Journal typing | no dropped characters |
| Replay without double reward | ledger unchanged |
| Median session completion (technical) | all 11 pre-test items answerable without reload |
| Learner comprehension (human) | ≥ 80% can explain one concept they learned |

## 5. Evidence index

See `PLAYTEST_REPORT.md` and `evidence/`.