# 10 — QA Plan and Acceptance Criteria

## 1. Test layers

- Unit tests: pure Story Mode engines and validators.
- Integration tests: store, save, event bridge, Phaser adapters.
- Component tests: dialogue, choices, journal, quest tracker.
- End-to-end/manual tests: start, play, save, resume, finish.
- Regression tests: existing Mission Mode.

## 2. Movement and world

- Cardinal and diagonal movement work.
- Diagonal speed is normalized.
- Collision prevents walking through blocked tiles/objects.
- Camera follows player and respects map bounds.
- Player cannot move during dialogue, cutscene, pause, or transition.
- Interactables only activate within range.
- Interaction prompt identifies the correct target.
- Scene shutdown removes listeners and timers.

## 3. Narrative

- Every dialogue starts at a valid node.
- Every node reference resolves.
- Conditional choices appear correctly.
- Choice can only be selected once.
- Effects apply exactly once.
- One-time dialogue does not replay incorrectly.
- Cutscene skip applies required effects once.
- Re-entering a region does not duplicate completed story events.

## 4. Quest and collectibles

- Quest prerequisites are enforced.
- Main quest progression is clear.
- Side quests are optional.
- Duplicate events do not duplicate objective progress.
- Completed quests remain completed after reload.
- Collectibles are not counted twice.
- Unknown IDs fail safely.
- Journal reflects persisted state.

## 5. Save and migration

- New Story Mode save initializes.
- Save/resume restores expected region and checkpoint.
- Autosave persists important state transitions.
- Invalid checkpoint recovers safely.
- Story Mode reset does not affect Mission Mode.
- Mission Mode reset does not affect Story Mode.
- Migration preserves every existing mission field.
- Failed migration does not destroy original data.

## 6. Mission Mode regression gate

After any shared integration change:
- Open Mission Mode.
- Start and complete representative missions.
- Verify all existing mission entry points.
- Verify mission objectives and interaction prompts.
- Verify mission unlock progression.
- Verify rewards and completion records.
- Verify save/load.
- Verify existing mission narrative.
- Verify controls and camera.
- Verify return-to-menu and scene lifecycle.

Where feasible, automate the regression cases. At minimum, keep a repeatable manual checklist.

## 7. Responsive matrix

| Device class | Viewport |
|---|---|
| Desktop large | 1920×1080 |
| Desktop common | 1366×768 |
| Tablet portrait | 768×1024 or equivalent |
| Tablet landscape | 1024×768 or equivalent |
| Mobile small | 360×800 |
| Mobile common | 390×844 |
| Mobile large | 412×915 |

Also test browser zoom and device pixel ratio where relevant.

## 8. Performance and stability

- No duplicate Phaser.Game instances.
- No event listener leaks after repeated mode transitions.
- No runaway timers or tweens.
- No React state updates on every Phaser frame.
- No unhandled save errors.
- No major frame drops in the target starting region on representative devices.
- Assets load with visible loading feedback.

## 9. Release acceptance

Story Mode is not release-ready until:
- Prologue is playable end-to-end.
- Main quest guidance is understandable.
- Dialogue and choice systems are stable.
- Save/resume works.
- At least one ending path is fully testable; multiple endings must be complete before claiming the multiple-ending feature is finished.
- Keyboard and mobile controls work.
- Responsive QA passes.
- Mission Mode regression gate passes.
- Build, typecheck, lint, and tests pass.
- Known limitations are documented.
