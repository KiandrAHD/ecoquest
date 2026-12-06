# Phase 8 — Interactive Tutorial (design + implementation notes)

## Contract with the rest of the game

- The tutorial **never** mutates mission progress, Eco Coins, decisions, or the
  campaign save. It only stores its own outcome under `ecoquest.onboarding.v1`.
- It advances **only** on real gameplay signals coming across the typed bridge:
  - `PLAYER_MOVED` (throttled by 48 world px of accumulated travel),
  - `PLAYER_INTERACTED` with `objectId === "eco-companion"`,
  - `PLAYER_INTERACTED` with any non-ECO id while on the navigation step,
  - `activePanel === "learning"` / `"minigame"` from the authoritative app store.
- A wrong action never grants progress; it shows a gentle hint instead.

## Steps

| # | id | Requires | Satisfied by |
|---|---|---|---|
| 1 | `welcome` | button "Mulai Tutorial" | `startTutorial()` |
| 2 | `movement` | real movement | `PLAYER_MOVED` |
| 3 | `interaction` | talk to ECO | `PLAYER_INTERACTED` + `eco-companion` |
| 4 | `navigation` | reach a real target | `PLAYER_INTERACTED` + any other hotspot |
| 5 | `learning` | open learning panel | `activePanel === "learning"` |
| 6 | `minigame` | open mini-game | `activePanel === "minigame"` |
| 7 | `complete` | button "Mulai Mission 01" | `complete()` → persisted |

## State machine

`src/features/onboarding/tutorialFlow.ts` is pure and unit-tested (7 tests):
`createTutorialRun`, `startTutorial`, `advanceTutorial`, `currentTutorialStep`,
`isAwaitingAction`, `tutorialProgress`, `expectedSignal`. No React, no Phaser.

## Persistence

```ts
// ecoquest.onboarding.v1
{ version: 1, state: { status: "pending" | "completed" | "skipped", completedAt: string | null, revision: 1 } }
```

- Missing/corrupt payload → `pending` (first run).
- Payload from an older `revision` → `pending` again, so a rewritten tutorial can
  re-onboard returning players exactly once.
- `clearOnboarding()` removes **only** this key. Resetting the tutorial can never
  delete a campaign.

## Entry points

| Where | Action |
|---|---|
| First visit to Mission 01 (`save-our-river`) | Auto-shows when `autoTutorial` is on and status is `pending` |
| Main menu → *Cara Bermain* → "Coba kontrol langsung" | `startReplay()` then navigates to the world map |
| *Cara Bermain* → "Ulangi tutorial interaktif" | `startReplay()` |
| Pengaturan → Gameplay → "Ulangi tutorial interaktif" | Closes settings, `startReplay()`, opens Mission 01 |
| Tutorial card → "Lewati" | `skip()` (persisted, never asked again) |

## UX rules enforced

- The card is `pointer-events-none` on its wrapper, so the canvas and HUD remain
  usable while the player performs the requested action.
- Live region announces step changes (WCAG 4.1.3).
- Skipping is a first-class 44 px button, not a hidden ×.
- No modal focus trap: the tutorial is a coach mark, not a blocking dialog.
