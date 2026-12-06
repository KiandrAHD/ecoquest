# Phase 8 — Initial UX & Mobile Audit

> Status: IMPLEMENTED (audit written from a live inspection of the repository at
> the start of Phase 8). Evidence is code-level; no fabricated browser results.

## 0. Baseline gate (measured before any change)

| Check | Command | Result |
|---|---|---|
| Lint | `npm run lint` | pass (0 errors / 0 warnings) |
| Typecheck | `npm run typecheck` | pass |
| Tests | `npm run test` | 33 files, **238/238 pass** |
| Build | `npm run build` | pass — `index` 466.35 kB, `GameCanvas` 1,451.40 kB, `GamePrototype` 87.76 kB |

Branch `main`, working tree clean at start.

## 1. Architecture found (unchanged by Phase 8)

- **React** owns application UI and screen state (`appStore`), **Zustand** owns the
  authoritative domain state (`gameStore`, `settingsStore`), **Phaser** owns only
  transient world/render/input state. The two sides talk over a typed
  `EventTarget` bridge (`src/game/bridge/eventBridge.ts`, `events.ts`).
- One shared `WorldScene` renders every district; mission → district routing lives
  in `missionWorldRegistry.ts`. Navigation is a single A* pipeline
  (`gridAStar` → `QuestNavigator` → `NavigationPathRenderer`).
- Persistence is split across three versioned LocalStorage keys:
  `ecoquest.save.v1` (v6, domain), `ecoquest.settings.v1` (v1), and
  `ecoquest.progress.v1` (v1, journal). All reads are defensive/normalized.

## 2. Findings

Severity: **H** = blocks a first-time player, **M** = friction, **L** = polish.

### 2.1 Onboarding / discoverability

| # | Sev | File(s) | Cause | Planned fix |
|---|---|---|---|---|
| A1 | H | `src/features/menu/MainMenu.tsx` | "Mulai Petualangan" jumps straight to the World Map. There is no explicit **Lanjutkan Permainan** entry and no prominence for *Cara Bermain*. A new player cannot tell where the tutorial lives. | Rework menu: Mulai, Cara Bermain, Lanjutkan (only when a real save exists), Pengaturan. |
| A2 | H | `src/features/learning/HowToPlay.tsx` | "Cara Bermain" is static text only. No video, no interactive demo, no way to replay onboarding. | Add an interactive control tutorial + a lazy video component with a real fallback; add "Ulangi tutorial". |
| A3 | H | *(absent)* | There is **no interactive first-time tutorial** that validates real movement/interaction. New players are told to press keys but never guided through doing it. | New `InteractiveTutorial` overlay driven by real bridge events + persisted onboarding state. |
| A4 | M | `src/features/missions/guidance/MissionBriefing.tsx` | Briefing is dense text with no "how to move" practice. | Sequence the interactive tutorial after the briefing. |

### 2.2 Mobile controls

| # | Sev | File(s) | Cause | Planned fix |
|---|---|---|---|---|
| B1 | H | `src/features/game-ui/VirtualController.tsx` | Control is a **4-button D-pad**. Movement is digital and cannot express analog direction; small diagonal corners. | Add an analog joystick that feeds the *same* `PLAYER_INPUT` path (no second movement system). |
| B2 | M | `src/game/scenes/WorldScene.ts` | `touchInput` is boolean only; no analog vector. | Extend `PLAYER_INPUT` with an optional analog vector; keep booleans for the D-pad/keyboard. |
| B3 | H | *(absent)* | No **tap-to-move**. Touch users must steer manually to every hotspot, which is the #1 mobile frustration. | Tap-to-move using the existing A*; ground taps path the player, hotstpot taps still auto-interact. |
| B4 | M | `src/features/game-ui/InteractButton.tsx` | The interact button label is generic ("Interaksi"). Desktop shows "E · Periksa saluran air" in-world but the touch button does not name the object. | Contextual verb + label per object type (Bicara / Baca / Periksa / Ambil). |
| B5 | M | `GamePrototype.tsx` | No on-screen **hint** control during play. Once a player is lost there is no in-context help button. | Add a hint button to the HUD that reveals the current objective hint. |

### 2.3 Objective guidance

| # | Sev | File(s) | Cause | Planned fix |
|---|---|---|---|---|
| C1 | M | `MissionHud.tsx`, `QuestGuideCard.tsx` | Active objective is present but collapsed/one-line on small screens; distance only shows when expanded. | Add an always-visible compact objective line with direction + distance; contextual idle hint. |
| C2 | M | `Mission 05 (energy)` (historical) | Previously the offscreen direction arrow / route was confusing. The A* route + `directionIndicator` exist; verify guidance copy and Mission 05 target labels. | Confirm route + label rendering per mission; add tests. |

### 2.4 Accessibility / responsive

| # | Sev | File(s) | Cause | Planned fix |
|---|---|---|---|---|
| D1 | M | Various | `env(safe-area-inset-*)` used; `viewport-fit=cover` already added in Phase 7. Verify joystick/interact respect insets. | Keep safe-area padding; verify in QA. |
| D2 | M | *(verified Phase 7)* | Focus traps exist for dialogs. Tutorial overlay must add its own trap. | Reuse `useDialogFocusTrap`. |
| D3 | L | `VirtualController.tsx` | Feedback was color-only for pressed state. | Add size/shape/opacity + `aria-pressed` states, not color alone. |

### 2.5 Performance

| # | Sev | Cause | Planned fix |
|---|---|---|---|
| E1 | M | A tutorial video must not bloat the initial load. | Lazy-load the video component only when *Cara Bermain* opens; use poster + `preload="none"`. |
| E2 | L | Joystick could re-render React every pointer move. | Keep joystick state in refs + direct DOM/canvas writes; emit bridge events only on direction change. |
| E3 | L | Ensure no per-frame listener/object allocation. | Reuse existing update loop; emit moved-distance on a throttle. |

## 3. Assets

- **No video/footage/animation asset exists in the repository** (`public/` holds
  only `favicon.svg` and two branding PNGs). Phase 8 therefore ships an
  **interactive visual fallback** built from the real game UI + a documented video
  specification; it does **not** claim a video file exists.

## 4. Scope decision (what this phase changes)

1. Main menu + guided *Cara Bermain* with a real interactive control demo and a
   lazily-loaded video component wired to a config with no fake source.
2. Persisted, skippable, replayable interactive first-time tutorial that validates
   *real* movement, interaction, navigation, and panel opening.
3. Analog joystick + contextual interact button + hint button; mobile HUD spacing.
4. Tap-to-move on the existing A*, cancelled by manual input, pause, dialog, and
   scene transitions.
5. Objective guidance hardening + contextual idle hints.
6. Automated tests + QA docs; no fabricated device/screen-reader/FPS results.
