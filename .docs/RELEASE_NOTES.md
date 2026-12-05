# ECOQUEST — Release Notes

## Unreleased — Release Candidate preparation

Date: 5 December 2026

### Accessibility and touch (Phase 7.3)

- Focus traps and focus restoration added to the pause menu, mission briefing, mission-complete, next-mission, finale and city-report dialogs.
- Virtual D-pad and interact button are now operable from the keyboard.
- District mission card no longer nests a button inside `role="button"`.
- `viewport-fit=cover` enabled; toast dismiss, toggle and progress controls meet a 44 px minimum target and expose `aria-valuetext`.

### Campaign

- Six playable, linear chapters across six districts:
  1. Save Our River — Distrik Sungai
  2. Zero Waste Neighborhood — Distrik Pasar
  3. Clean Water Lessons — Distrik Pendidikan
  4. Grow the Green — Distrik Hijau
  5. Power the Future — Distrik Energi
  6. Circular City — Distrik Waste
- Added six named city indicators, story flags, City Report, and three deterministic ending outcomes.
- Save schema v6 migrates legacy saves without silently skipping inserted chapters.

### Stability

- Completion ledger protects mission rewards from double grants across reloads and replay.
- Locked/cross-district mission navigation is rejected in central screen access policy.
- Phaser lifecycle owns one runtime per mounted game canvas and destroys it on unmount.
- Visual QA harness now unlocks test missions through the same app store module instance. Earlier harness screenshots for locked missions could show a world-map fallback; rerun captures now show all six real district-mission pages.

### Education and copy

- Corrected Indonesian typo, mixed-language/foreign-character text, and awkward assessment wording.
- Clarified compost wording to avoid presenting fermentation as the only composting process.
- Pre/post tests, mini-games, lesson panels, feedback, Learning Report, and City Report remain data-driven.

### Accessibility and touch

- Interactive cards expose button semantics and keyboard activation.
- Learning, dialogue, mini-game, and decision overlays trap Tab focus and restore focus only to connected elements.
- Compact virtual D-pad targets are 44×44 CSS px; pointer capture helps prevent stuck movement when a finger leaves a control.

### Quality gates (local)

```text
npm run lint      PASS
npm run typecheck PASS
npm run test      PASS — 33 files / 238 tests
npm run build     PASS
```

### Not included / pending

- No production deployment. Owner authorization required.
- No fabricated learner results. Human playtest for 5–10 students remains pending.
- Continuous fresh browser campaign, full responsive/device matrix, assistive-technology audit, runtime performance profiling, and green remote CI run remain release gates.
- Phase 7 QA evidence: `.docs/qa/`; playtesting instruments: `.docs/playtesting/`.
