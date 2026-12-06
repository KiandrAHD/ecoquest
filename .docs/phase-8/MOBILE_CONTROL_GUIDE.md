# Phase 8 — Mobile Control Guide

## Controls on touch

| Control | Location | Behaviour |
|---|---|---|
| Mode toggle (`Joystick` / `D-pad`) | Above the control cluster, bottom-left | Switches input shape. Both feed the same `PLAYER_INPUT` event. |
| Analog joystick | Bottom-left, 96–112 px pad | Drag the knob; 0.15 deadzone; direction is analog, not 8-way. |
| D-pad | Bottom-left (after toggle) | Four 44 px buttons, hold to walk, keyboard Enter/Space works. |
| Interact | Bottom-right, 56–64 px | Disabled until Phaser reports a target; verb changes to Bicara/Baca/Periksa/Tanya. |
| Tap-to-move | Anywhere on open ground | Gold ring marks the destination; the player walks the A* route. |
| Hint | HUD row | Shows the active objective's hint and target label. |
| Pause | HUD row | Also on `Esc` (keyboard). |

## Cancellation rules (no stuck walking)

Movement releases on: `pointerup`, `pointercancel`, `lostpointercapture`, window
blur, `document.hidden`, controller disabled (pause/panel), and unmount.
Auto-walk cancels on: any manual input, a hotspot tap, pause, stuck recovery, or
scene shutdown.

## Why there is still only one movement system

`VirtualController` and `WorldScene` never own separate physics. The joystick emits
`{ axisX, axisY }`, the D-pad emits `{ up, down, left, right }`, keyboard reads
Phaser's own key objects, and tap-to-move reuses `planTapRoute` → `findGridPath`.
`WorldScene.updateMovement` picks the analog vector when it is non-zero, otherwise
the booleans. Collision, sliding, recovery, and the A* route are shared.

## Desktop is unchanged

- WASD and arrows still move; `E` still interacts; `Esc` still pauses.
- D-pad stays the default control, so keyboard-only players keep the labelled
  buttons from Phase 7.
- Clicking a hotspot still walks and interacts; clicking ground now also walks.

## Settings

| Setting | Default | Effect |
|---|---|---|
| `touchControls` | `auto` | `auto` = show on coarse pointers, `always`, `never`. |
| `tapToMove` | `true` | Enables tap/click-to-move; pushed to Phaser via `SET_WORLD_PREFS`. |
| `autoTutorial` | `true` | Auto-shows the guided tutorial for a new player. |

## Not verified

Real-device thumb reach, glove/one-handed use, and measured FPS on low-end Android
are **pending**. Only DOM-level behaviour is automated.
