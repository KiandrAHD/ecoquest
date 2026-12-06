# Phase 8 — User Acceptance Test ("ZERO GUESSWORK GAMEPLAY")

> **Execution status: NOT EXECUTED.** This is the script for a human tester with a
> brand-new profile. No result below is filled in or simulated.

## Setup

1. Fresh browser profile or clear `localStorage` for the origin.
2. Two runs: desktop 1366×768 keyboard+mouse, and one real phone (Android or iOS).
3. Do not read documentation first; the game must teach itself.

## Acceptance criteria

| # | Scenario | Pass condition | Desktop | Mobile | Notes |
|---|---|---|---|---|---|
| 1 | Open the game | Player understands what EcoQuest is without help | Pending | Pending | |
| 2 | Main menu | "Mulai", "Cara Bermain", "Pengaturan" visible; "Lanjutkan" hidden on a fresh profile | Pending | Pending | |
| 3 | Open *Cara Bermain* | Player learns the controls in under 60 s; no fake video appears | Pending | Pending | |
| 4 | Start Mission 01 | Interactive tutorial appears automatically | Pending | Pending | |
| 5 | Tutorial step 2 | Player moves without being told twice | Pending | Pending | |
| 6 | Tutorial step 3 | Player talks to ECO; `E` / Interact both work | Pending | Pending | |
| 7 | Tutorial step 4 | Player reaches the first objective by following the gold route/arrow | Pending | Pending | |
| 8 | Tutorial steps 5–6 | Learning panel and mini-game open while the tutorial is up | Pending | Pending | |
| 9 | Tutorial skip | "Lewati" works immediately and is not asked again | Pending | Pending | |
| 10 | Replay | Settings → "Ulangi tutorial interaktif" re-runs the tutorial without wiping progress | Pending | Pending | |
| 11 | Mobile joystick | Analog walking feels smooth; releasing the thumb stops the player within 1 frame | Pending | Pending | |
| 12 | Tap-to-move | Tapping ground walks there with a visible destination ring | Pending | Pending | |
| 13 | Tap-to-move cancel | Touching the joystick cancels auto-walk instantly | Pending | Pending | |
| 14 | Interact verb | Button reads Bicara / Baca / Periksa / Tanya matching the object | Pending | Pending | |
| 15 | Hint | HUD hint names the current target and how to reach it | Pending | Pending | |
| 16 | Objective clarity | In **all six** missions the player can state the next action | Pending | Pending | Mission 05 priority |
| 17 | No regression | Missions, mini-games, decisions, reflections, endings, and saved progress still work | Pending | Pending | |
| 18 | "Finish the start of Mission 01 unassisted" | Tester completes the first objective without asking for help | Pending | Pending | Primary goal |

## Recording

Log per row: pass/fail, time taken, verbatim confusion quotes, screenshot path.
Store results in `.docs/phase-8/UAT_RESULTS.md` when a human runs it.
