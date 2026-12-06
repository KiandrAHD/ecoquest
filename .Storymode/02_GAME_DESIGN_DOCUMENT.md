# 02 — Game Design Document (GDD)

## 1. Genre and perspective

- Genre: Educational Adventure RPG.
- Perspective: Top-Down 2D.
- Camera: Orthogonal top-down; no isometric projection in Story Mode.
- Narrative style: Hybrid.
- World structure: One connected overworld divided into regions, unlocked progressively.
- Session design: Short exploration sessions with clear quest goals and optional discoveries.

## 2. Core gameplay loop

1. Enter or explore a region.
2. Notice a character, landmark, object, or environmental issue.
3. Interact, investigate, or collect evidence.
4. Receive information and update the journal or quest tracker.
5. Decide how to respond where a meaningful choice exists.
6. Complete objectives and observe world/NPC changes.
7. Unlock the next story beat or region.
8. Save progress.

## 3. Movement

Recommended baseline:
- Eight-direction movement.
- Normalized diagonal movement to prevent faster diagonal travel.
- Smooth acceleration is optional; prioritize predictable control.
- Tile and object collision.
- Character facing updates from last meaningful movement direction.
- Interaction uses facing direction and/or a short proximity radius.

Keyboard defaults:
- W / Arrow Up: move up.
- S / Arrow Down: move down.
- A / Arrow Left: move left.
- D / Arrow Right: move right.
- E: interact.
- Space / Enter: advance dialogue.
- Escape: pause or close current overlay.
- J: open journal (if no input conflict).

Mobile:
- Virtual joystick.
- Contextual interact button.
- Journal and pause buttons.
- Optional tap-to-move, provided it does not conflict with selecting UI.
- Touch targets must be comfortably sized.

All bindings must be configurable or at least centralized.

## 4. Interaction design

Interaction is proximity-based and contextual. The player must not activate every object merely by walking past it.

When an interactable is in range:
- Show a contextual prompt, e.g. `E — Bicara dengan Aruna`.
- On mobile, show a clear interact button.
- Identify the target in the prompt.
- Ensure only one best target is selected at a time.
- Prefer the target the player faces; use deterministic tie-breaking.

Interaction types:
- Talk to NPC.
- Inspect object.
- Read sign or document.
- Collect item.
- Enter/exit area.
- Trigger scripted event.
- Operate mechanism or puzzle.

## 5. Region progression

Use gated region transitions driven by explicit Story Mode prerequisites. Do not use Mission Mode unlock rules.

Region access should be understandable:
- Show locked state and a short reason.
- Update the map/journal when a region unlocks.
- Never hide the only route to the next main objective behind an optional collectible.

## 6. Quest design

Quest categories:
- Main: required to advance the core narrative.
- Side: optional character or regional stories.
- Discovery: exploration-based records and collections.

Quest status:
- `locked`
- `available`
- `active`
- `completed`
- Optional `failed` only if failure is a deliberate, recoverable design feature.

Every active main quest must have:
- A concise objective.
- A visible next step.
- A target or location hint.
- A completion condition.
- Recovery guidance if the player misses a trigger.

Do not make a quest fail because the player leaves a region or closes the game.

## 7. Choice design

Choices must be legible and consequential. Before a choice, communicate the situation; after a choice, provide feedback.

A choice may affect:
- NPC relationship or trust.
- Future dialogue.
- Quest availability.
- Regional condition.
- Story flags.
- Ending evaluation.

Avoid fake choices that promise consequences but never change anything. Not every dialogue line needs a branch. Use controlled branch-and-rejoin structure to keep production manageable.

## 8. Difficulty and player guidance

The first playable sequence should teach one concept at a time:
1. Move.
2. Approach an NPC.
3. Interact.
4. Read dialogue.
5. Inspect an object.
6. Follow a quest marker.
7. Complete a simple objective.

Tutorial hints should be dismissible and should not permanently block movement. If a player is idle or repeatedly moves away from the objective, offer a subtle reminder.

## 9. Camera and world scale

Recommended initial technical baseline, to be validated against assets:
- Tile size: 32×32 logical pixels.
- Character sprite: approximately 32×48 logical pixels.
- Camera follows the player with sensible dead-zone or smoothing.
- Depth sorting uses world Y or a consistent foot-point anchor.
- Zoom is configurable and clamped.
- UI scaling is independent of world zoom.

These are starting points, not mandatory asset dimensions. The actual repository and art pipeline take precedence.

## 10. First playable scope

The first playable milestone should include:
- One small starting region.
- One player character.
- A small number of NPCs.
- Movement and collision.
- Interaction prompt.
- One short dialogue.
- One simple main quest.
- One checkpoint and save/resume.
- Keyboard and mobile control support.
- No dependency on Mission Mode progress.
