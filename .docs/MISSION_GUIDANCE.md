# Mission Guidance

Status: **integrated**.

## Authoritative source

`src/data/missionDefinitions.ts` owns player-facing mission copy, objective guidance, completion requirements, and `unlocks`. `src/engine/missionFlow.ts` turns those definitions plus authoritative `gameStore` state into one active stage. `GamePrototype` does not hardcode Mission 02 or Mission 03 next steps.

Stage order:

1. `briefing`
2. `investigation`
3. `learning` (required materials and passed mini-game)
4. `decision`
5. `world-consequence`
6. `reflection`
7. `completion`

`QuestGuideCard` reads `getMissionFlow()`. It exposes only active-stage instructions, destination, progress, and missing requirements. Reflection action opens Journal directly at validated reflection form.

## Layout and interaction

- Guide lives below top-left HUD in `MissionHud`, never bottom-left.
- Default guide is collapsed except large desktop viewport; expanded content scrolls inside max-height panel.
- Virtual controller stays bottom-left; interaction button stays bottom-right; interaction prompt stays bottom-center above controls.
- `env(safe-area-inset-*)` protects fullscreen/mobile insets.
- Overlay shells use `pointer-events-none`; controls/cards opt in with `pointer-events-auto`.

## Reflection validation

`JournalDialog` trims empty text, calls `useGameStore.addReflection(text, missionId)`, then returns focus to mission flow. `settleMissionCompletion()` checks mission-scoped stored reflection together with objectives, learning, decision, and mini-game. No UI state can bypass completion gates.

## Development diagnostics

Development builds mount `MissionDiagnosticsPanel`. It reads authoritative store/evaluator and shows lifecycle, objectives, learning, decision, mini-game, reflection count, ledger status, transition status, and exact missing requirements. Production builds omit panel through `import.meta.env.DEV`.
