# ECOQUEST — Known Issues

Last reviewed: 6 December 2026.

This register lists open risks honestly. Closed defects belong in `.docs/PHASE_AUDIT.md` with test evidence.

| ID | Severity | Status | Issue | Impact | Mitigation / owner action |
|---|---|---|---|---|---|
| KI-01 | High release risk | Pending verification | No single fresh browser recording yet proves landing → pre-test → all six missions → post-test → Learning Report → City Report/ending. | Segment tests and screenshots cannot replace end-to-end player flow evidence. | Run and record fresh campaign before release. |
| KI-02 | High release risk | Blocked | Human playtest with 5–10 students not run in this environment. | Navigation clarity and learning outcomes lack real-user evidence. | Run protocol in `.docs/playtesting/PLAYTEST_GUIDE.md`; do not fabricate results. |
| KI-03 | Medium | Pending | Complete responsive/touch matrix not manually verified on real 360×640, 390×844, 768×1024, 1366×768, 1920×1080 devices/browsers. | Clipping, touch, safe-area, and fullscreen bugs may remain. | Execute checklist; file defects with viewport/device evidence. |
| KI-04 | Medium | In progress | Focus traps and keyboard paths added to pause/briefing/transition dialogs and virtual controls; screen-reader, keyboard-only end-to-end, high-contrast, and measured contrast verification still unexecuted. | Canvas-first interactions may still be unusable without equivalent mission controls. | Test NVDA/VoiceOver/TalkBack; add semantic fallback controls for any inaccessible interaction. |
| KI-05 | Medium | Pending | `GameCanvas` production chunk is 1,451.40 kB (383.21 kB gzip). | Slow first mission load on constrained networks/devices. | Profile transfer/FPS/memory; keep Phaser lazy-loaded; code-split only with gameplay regression tests. |
| KI-06 | Medium | Pending | GitHub Actions workflow is configured but no remote run can be claimed until pushed. | No hosted CI evidence yet. | Push branch; confirm green workflow on GitHub. |
| KI-07 | Low | Observed and fixed in QA harness | Earlier district visual-QA harness mutated a separate dev-imported Zustand store, so locked mission pages fell back to World Map. | Screenshot evidence could be misleading, not a player runtime defect. | Fixed with app-owned dev QA helper; six real mission-page captures rerun with no console errors. |
| KI-08 | High release risk | Open | Dialogs now trap focus and virtual controls accept keyboard input, but no screen-reader or keyboard-only end-to-end session has been run, so WCAG 2.2 AA conformance is unproven. | Accessibility claims must stay qualified until AT verification is recorded. | Run the procedure in `.docs/qa/ACCESSIBILITY_AUDIT.md`. |
| KI-09 | Medium | Open | No fresh continuous browser playthrough was achieved this session; the smoke test stopped at the pre-test screen. | Campaign/report/ending UI evidence still rests on tests rather than observation. | Record landing → six missions → post-test → reports → ending in one session. |
| KI-10 | High release risk | Open | Phase 8's interactive tutorial, joystick, and tap-to-move are automated-tested (DOM) but not yet browser-, device-, or screen-reader-verified; the video tutorial is a spec only (`TUTORIAL_VIDEO.available === false`). | Onboarding "zero guesswork" claim and mobile feel are unproven on real hardware. | Run `.docs/phase-8/USER_ACCEPTANCE_TEST.md` on desktop + one phone; record the video per `.docs/phase-8/VIDEO_TUTORIAL_SPECIFICATION.md`. |
| KI-11 | Medium | Open | Six Phase 8 commits are local only; `git push origin main` failed with `Could not resolve host: github.com`. | Remote `main` is behind local `main`. | Re-run `git push origin main` when networking is available; no history rewrite was performed. |

## No known unresolved data-loss defect

Automated tests cover corrupt LocalStorage defaults, legacy migration, progression reconciliation, completion ledger, and replay no-double-reward. This is not proof against every browser/storage failure; backup and rollback guidance remains required before deployment.

## Reporting

Use playtest bug format in `.docs/playtesting/PLAYTEST_GUIDE.md`. Never include player names, school IDs, emails, or credentials in issue reports or screenshots.
