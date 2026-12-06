# ECOQUEST — Release Checklist

Target: **Phase 7 Release Candidate**. Mark only with evidence from current build. Last technical validation: 5 December 2026.

Legend: `[x] Verified` · `[/] Implemented, not fully verified` · `[ ] Pending` · `[!] Blocked`

## Source and integrity

- [x] TypeScript strict build passes: `npm run typecheck`.
- [x] Lint passes: `npm run lint`.
- [x] Automated tests pass: `npm run test` - 38 files / 273 tests.
- [x] Production build passes: `npm run build`.- [x] No secrets or `.env` files added. `.gitignore` excludes environment files.
- [x] Product docs under `.ECOQUEST_Project_Documentation/` remain read-only.

## Campaign and learning

- [x] Six linear missions / six districts defined and covered by tests.
- [x] Locked mission and cross-district access rejected by store/screen policy tests.
- [x] Completion ledger prevents duplicate rewards; replay preserves ledger/world history tests.
- [x] Save schema v6 normalizes corrupt input and migrates legacy indicator/progression data tests.
- [x] Pre-test/post-test, deterministic scoring, Learning Report tests.
- [x] City Report and three deterministic ending conditions tests.
- [/] One fresh, continuous manual run from landing through all six missions, post-test, Learning Report, and City Report/ending. Fresh browser evidence now covers pre-test submission, Mission 01 briefing, Phaser canvas, hotspot interaction, learning panel, and objective completion; full six-mission run still needed.
- [/] All three ending branches exercised in browser UI. Engine conditions tested; UI branch evidence incomplete.

## Browser, accessibility, mobile

- [x] Visual QA run: 28 screenshots, desktop/mobile smoke views, no browser console errors (5 December 2026).
- [x] District visual QA repair verified: six detail pages and six correct mission pages captured; no fallback-to-map false evidence.
- [x] Keyboard focus trap added to learning, dialogue, mini-game, decision, pause, briefing, mission-complete, next-mission, finale, and city-report dialogs; virtual D-pad/interact controls now accept keyboard input.
- [x] Compact virtual D-pad targets raised to 44×44 CSS px and pointer capture added.
- [x] `viewport-fit=cover` enabled so safe-area insets apply on notched devices.
- [/] Manual responsive checks at 360×640, 390×844, 768×1024, 1366×768, 1920×1080. Browser DOM overflow checks pass at 360/390/768 on six major non-game screens; full visual/touch matrix pending.
- [/] Real touch-device checks (virtual controls, scrolling, fullscreen/safe areas) pending.
- [x] Phase 8 onboarding + mobile controls implemented and automated-tested: menu Cara Bermain, honest video fallback, 7-step interactive tutorial, analog joystick + D-pad, contextual interact verb, HUD hint, tap-to-move. See `.docs/phase-8/PHASE_8_FINAL_REPORT.md`.
- [/] Phase 8 browser/device/screen-reader verification and human UAT pending (`.docs/phase-8/USER_ACCEPTANCE_TEST.md`).
- [/] Screen reader and contrast audit with NVDA/VoiceOver/TalkBack and contrast tool pending.

## Performance

- [x] Landing defers Phaser through lazy WorldMap/GamePrototype imports.
- [x] Phaser lifecycle destroys game instance and listeners on unmount.
- [x] Production build measured: `GameCanvas` 1,451.40 kB / 383.21 kB gzip; main 466.35 kB / 136.25 kB gzip; CSS 69.74 kB / 12.65 kB gzip.
- [/] Runtime FPS, memory, and network throttling measurements pending.
- [/] Bundle budget enforcement in CI pending; current warning threshold is not a release-quality budget.

## CI and deployment

- [x] GitHub Actions workflow exists at `.github/workflows/ci.yml`; uses `npm ci`, then actual lint/typecheck/test/build scripts on push and pull request.
- [x] CI run on GitHub observed green for `9fe0bf3`: run `47541904831`.
- [ ] Hosting target, production URL, and environment configuration confirmed.
- [ ] Production deploy authorized by project owner.
- [ ] Incognito production smoke test completed.
- [ ] Rollback owner and prior build artifact identified.

## Human playtesting

- [x] Guide, observation sheet, feedback questionnaire, and report template prepared.
- [x] Phase 7.4 instruments: `.docs/playtesting/PROTOCOL.md`, `PARTICIPANT_TASKS.md`, `OBSERVATION_FORM.md`, `QUESTIONNAIRE.md`, `RESULTS_TEMPLATE.md`.
- [!] 5–10 real student sessions blocked/pending; no results fabricated.
- [ ] Critical/high playtest findings fixed and retested.

## Release decision

- Current recommendation: **INTERNAL TESTING READY / NOT YET READY FOR PUBLIC PRODUCTION DEPLOYMENT**.
- Required before GO: green remote CI, full fresh campaign evidence, mobile/accessibility verification, performance runtime measurements, real student playtest or explicitly approved waiver, deployment authorization.
- Phase 7 QA detail: `.docs/qa/RELEASE_READINESS_REPORT.md`.
