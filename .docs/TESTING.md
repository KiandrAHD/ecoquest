# Testing

Phase 2 tests live in `tests/unit/phase2.test.ts`. Coverage: indicator bounds, Eco Coin budget, deterministic simulation, duplicate decision rejection, mission lifecycle, required objective completion, sequential mission unlocking, and documented default state. Existing bridge, store, navigation, and canvas tests remain active.

Decision system tests:

- `tests/unit/decisions.test.ts` — prerequisites, non-mutating preview, budget, application, indicator math, duplicate rejection, negative balance guard, versioned persistence.
- `tests/integration/decisionPanel.test.tsx` — panel rendering, fullscreen portal into `GameplayStage`, preview/confirm/apply/impact flow, cancelled confirmation, pause/resume bridge, scroll lock, resume-only-when-needed, VirtualController disabling.

Current suite: 7 files / 40 tests.

Quality gate commands:

```text
npm run lint
npm run typecheck
npm run test
npm run build
```
