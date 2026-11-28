/**
 * Numeric colors used inside the Phaser canvas.
 * Mirrors the design tokens in `src/styles/index.css` so the game reads as part
 * of the same visual system as the React UI.
 */
export const GAME_PALETTE = {
  sky: 0xbfe3f2,
  grass: 0xa7d08a,
  grassDark: 0x8cbf6e,
  river: 0x4aa3c7,
  path: 0xe2d6b6,
  building: 0xf2e2c4,
  buildingRoof: 0xd98b6a,
  ink: 0x253f31,
  paper: 0xfffffb,
  forest: 0x246747,
  leaf: 0x4d8b53,
  water: 0x079ac4,
  market: 0xbc8617,
  energy: 0xb78000,
  yellow: 0xe5bc50,
  mint: 0xe7f1df,
} as const;
