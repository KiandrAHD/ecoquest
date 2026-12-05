# ECOQUEST — Release Checklist

Target: **Phase 7 Release Candidate**. Mark only with evidence from current build. Last technical validation: 5 December 2026.

Legend: `[x] Verified` · `[/] Implemented, not fully verified` · `[ ] Pending` · `[!] Blocked`

## Source and integrity

- [x] TypeScript strict build passes: `npm run typecheck`.
- [x] Lint passes: `npm run lint`.
- [x] Automated tests pass: `npm run test` — 30 files / 217 tests.
- [x] Production build passes: `npm run build`.
- [x] No secrets or `.env` files added. `.gitignore` excludes environment files.
- [x] Product docs under `.ECOQUEST_Project_Documentation/` remain read-only.

## Campaign and learning

- [x] Six linear missions / six districts defined and covered by tests.
- [x] Locked mission and cross-district access rejected by store/screen policy tests.
- [x] Completion ledger prevents duplicate rewards; replay preserves ledger/world history tests.
- [x] Save schema v6 normalizes corrupt input and migrates legacy indicator/progression data tests.
- [x] Pre-test/post-test, deterministic scoring, Learning Report tests.
- [x] City Report and three deterministic ending conditions tests.
- [/] One fresh, continuous manual run from landing through all six missions, post-test, Learning Report, and City Report/ending. Segment/browser evidence and automation exist; continuous fresh run still needed.
- [/] All three ending branches exercised in browser UI. Engine conditions tested; UI branch evidence incomplete.

## Browser, accessibility, mobile

- [x] Visual QA run: 28 screenshots, desktop/mobile smoke views, no browser console errors (5 December 2026).
- [x] District visual QA repair verified: six detail pages and six correct mission pages captured; no fallback-to-map false evidence.
- [x] Keyboard focus trap added to learning, dialogue, mini-game, and decision overlays; automated regression coverage still needs expansion.
- [x] Compact virtual D-pad targets raised to 44×44 CSS px and pointer capture added.
- [/] Manual responsive checks at 360×640, 390×844, 768×1024, 1366×768, 1920×1080. Smoke screenshots only; complete manual viewport checklist pending.
- [/] Real touch-device checks (virtual controls, scrolling, fullscreen/safe areas) pending.
- [/] Screen reader and contrast audit with NVDA/VoiceOver/TalkBack and contrast tool pending.

## Performance

- [x] Landing defers Phaser through lazy WorldMap/GamePrototype imports.
- [x] Phaser lifecycle destroys game instance and listeners on unmount.
- [x] Production build measured: `GameCanvas` 1,451.40 kB / 383.21 kB gzip; main 465.10 kB / 135.88 kB gzip; CSS 69.78 kB / 12.66 kB gzip.
- [/] Runtime FPS, memory, and network throttling measurements pending.
- [/] Bundle budget enforcement in CI pending; current warning threshold is not a release-quality budget.

## CI and deployment

- [x] GitHub Actions workflow exists at `.github/workflows/ci.yml`; uses `npm ci`, then actual lint/typecheck/test/build scripts on push and pull request.
- [ ] CI run on GitHub observed green after workflow is pushed. Requires repository push/remote execution.
- [ ] Hosting target, production URL, and environment configuration confirmed.
- [ ] Production deploy authorized by project owner.
- [ ] Incognito production smoke test completed.
- [ ] Rollback owner and prior build artifact identified.

## Human playtesting

- [x] Guide, observation sheet, feedback questionnaire, and report template prepared.
- [!] 5–10 real student sessions blocked/pending; no results fabricated.
- [ ] Critical/high playtest findings fixed and retested.

## Release decision

- Current recommendation: **CONDITIONAL / NOT YET READY FOR PUBLIC PRODUCTION DEPLOYMENT**.
- Required before GO: green remote CI, full fresh campaign evidence, mobile/accessibility verification, performance runtime measurements, real student playtest or explicitly approved waiver, deployment authorization.
