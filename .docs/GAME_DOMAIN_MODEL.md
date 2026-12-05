# Game Domain Model

Phase 2 domain state lives in `src/domain/types.ts` and `src/stores/gameStore.ts`.

- `PlayerState`: non-negative Eco Coins.
- `CityState`: six named indicators (`waterQuality`, `wasteManagement`, `environmentalAwareness`, `biodiversity`, `energyEfficiency`, `circularEconomy`) plus applied decision IDs. Each is clamped to [0, 100] on every store mutation.
- `MissionDefinition`: stable mission, objective, and decision configuration.
- `MissionProgress`: lifecycle and objective lifecycle keyed by stable IDs.
- `ProgressionState`: all mission progress.
- `LearningProgress`: completed learning IDs.
- `ReflectionEntry`: persistent player reflection.

React and Phaser do not own duplicate domain state. Boundary normalization clamps indicators and Eco Coins and rejects malformed save values.
