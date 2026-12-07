# Story Mode Marker and Debug Bugfix Report

## Scope

Fixed two Story Mode bugs:

- Completed objective markers, routes, and minimap targets persisted after objective progression.
- Collision/debug overlay could appear during normal play.

Mission Mode code path preserved.

## Marker fix

- Navigation payload now carries `objectiveId`, `regionId`, and monotonic `revision`.
- Phaser scene rejects stale, completed, mismatched-region, and invalid objective requests.
- Objective state changes revalidate current marker target against authoritative Story Mode state.
- Clear requests are explicit and revision-aware.
- Marker, route, arrival pulse, and tweens use idempotent cleanup.
- Minimap renders objective target only when active target exists.
- Scene restart and region changes destroy old navigation visuals.

## Debug fix

- Collision debug disabled by default.
- F2 listener binds only in development with explicit opt-in.
- Opt-in requires `?storyDebug=1` (also `true` or `collision`) or dev-console flag `window.__ECOQUEST_STORY_DEBUG__ = true`.
- Production builds ignore all debug opt-in values.
- Debug layer clears and destroys on disable, scene reset, and shutdown.
- No debug state persists to save data or localStorage.

## Regression coverage

Added tests for:

- Active objective marker creation.
- Completed objective cleanup.
- Stale revision rejection.
- Region mismatch and region reset cleanup.
- Null/explicit clear requests.
- Target identity mismatch.
- Repeated cleanup safety.
- Minimap target removal while player marker remains.
- React-to-Phaser navigation payload contract.
- Production/default/explicit debug activation policy.
- Debug layer reset and cleanup.

## Verification

Passed:

- `npm run typecheck`
- `npm run lint`
- `npm test` — 52 files, 400 tests
- `npm run build`
- Targeted marker/debug tests — 22 tests
- Story HUD tests — 5 tests
- Story navigation contract tests — 2 tests
- Browser QA: loaded Story Mode, created new save, confirmed world HUD, mission panel, minimap, dialog, and controls render without accidental debug overlay.

Browser limitation: automated browser session could not complete gameplay progression through objective completion, so marker removal after an in-world interaction was covered by regression tests instead.

## Commits

- `e623996 fix(story-mode): prevent accidental collision debug overlay`
- `0e5e4d1 fix(story-mode): clear completed objective markers`
- `1233abf test(story-mode): add marker lifecycle and debug regression tests`
