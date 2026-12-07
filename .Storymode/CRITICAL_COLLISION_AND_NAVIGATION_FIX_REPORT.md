# Story Mode Collision and Navigation Fix Report

## Scope

- Story Mode collision debug overlay lifecycle and activation.
- Silverstream bridge, shore, and downstream sample reachability.
- Mission Mode and other maps preserved.

## Findings

### Collision debug overlay

`collisionDebugEnabled()` requires both `import.meta.env.DEV` and explicit page-load opt-in through `?storyDebug=1` or `window.__ECOQUEST_STORY_DEBUG__ = true`. Production ignores both mechanisms. `StoryWorldScene` binds F2 only after opt-in, resets debug state during create/shutdown, and destroys graphics during disable and cleanup.

Browser QA verified:

- Normal Story Mode: `debugVisible: false`, no debug layer.
- Silverstream fresh scene: no green grid reproduced.
- Explicit F2 opt-in: debug layer appears only after flag and F2.
- F2 off: `debugVisible: false`, no debug layer.
- Region restart: debug state resets and debug layer is destroyed.
- Six repeated region restarts: no marker, route, or debug-layer leak.

Overlay colors remain red, blue, cyan, and pale grey. No green debug renderer exists in Story Mode source.

### Silverstream navigation

Both bridges crossed water, but downstream shore geometry was blocked. The south-east rock block, bench, and nearby prop layout prevented a valid path from bridge two to `(36,19)`.

Fixes:

- Move south-east rock block down one tile.
- Move obstructing downstream bench above shore path.
- Share player footprint `{ halfWidth: 10, halfHeight: 7 }` between movement and A* walkability.
- Keep water blocked except authored bridge tiles.
- Add reachability diagnostic data for target candidates and bridge coverage.

## Tests

- `npm run typecheck` passed.
- `npm run lint` passed.
- `npm test -- --run` passed: 59 files, 432 tests.
- `npm run build` passed. Existing Vite chunk-size warning remains.
- Focused Silverstream, collision, and transition tests passed: 3 files, 18 tests.

## Browser QA

Fresh dev build tested with `agent-browser` at `http://localhost:5180`.

Screenshots captured during QA outside repository:

- `story-before-greenhaven.png`
- `story-silverstream.png`
- `story-debug-on.png`

## Deliberate simplification

No new debug renderer or CSS hiding added. Existing explicit opt-in and lifecycle cleanup already satisfy production safety; code changes stay focused on authoritative footprint-aware navigation and Silverstream geometry.
