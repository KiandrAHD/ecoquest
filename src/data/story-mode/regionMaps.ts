import type { StoryCondition } from "@/domain/story-mode/storyConditions";
import type { StoryFacing, StoryRegionId } from "@/domain/story-mode/storyTypes";
import type { StoryInteractableDefinition } from "@/domain/story-mode/worldTypes";
import { STORY_TILE_SIZE } from "./regionDefinitions";
import { expandStoryRegionMap, type RegionScatterSpec } from "./storyWorldScatter";

export interface StoryBlock {
  /** Tile coordinates. */
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "wall" | "water" | "building" | "tree" | "rock" | "path";
}

/** Named place shown on the minimap and in the HUD. Coordinates are tiles (centre). */
export interface StoryLandmark {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface StoryDiscoveryZone {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
}

export interface StoryRegionExit {
  id: string;
  label: string;
  /** World position (logical pixels). */
  x: number;
  y: number;
  radius: number;
  toRegionId: StoryRegionId;
  toEpisodeId: string;
  requires?: StoryCondition[];
}

/**
 * Decorative / structural world props. Coordinates are tiles: `x` is the left
 * column (or centre column for single-tile props) and `y` is the foot row
 * (the bottom row of the footprint). `w`/`h` are tile extents for wide props.
 * Rendering uses foot-point depth; only the base box collides (see
 * `storyMapCollision`), so canopies/roofs may overhang the player.
 */
export type StoryPropKind =
  | "tree-large"
  | "tree-small"
  | "bush"
  | "flowers"
  | "garden-bed"
  | "fence"
  | "gate"
  | "bench"
  | "lamp"
  | "sign"
  | "board"
  | "crate"
  | "barrel"
  | "stall"
  | "well"
  | "house-small"
  | "barn"
  | "hedge"
  | "rock-cluster"
  | "solar-panel"
  // --- environmental landmarks (Story Mode world expansion) ---
  | "silt-mound"
  | "algae-patch"
  | "river-foam"
  | "compass-stone"
  | "sick-tree"
  | "logbook"
  | "fallen-log"
  | "fern"
  | "mushrooms"
  | "roots"
  | "canopy-shadow"
  | "arch-gate"
  // --- biome vegetation (varied per region) ---
  | "palm"
  | "bamboo"
  | "banana"
  | "pine"
  | "reed"
  | "fern-cluster"
  | "flowering-bush"
  | "moss-rock"
  | "ancient-tree"
  | "vine"
  // --- settlement / town life ---
  | "cart"
  | "pot"
  | "planter"
  | "chair"
  | "table"
  | "trash-bin"
  | "signpost"
  | "haystack"
  // --- ruins / ancient valley ---
  | "ruin-pillar"
  | "ruin-wall"
  | "standing-stone"
  | "statue"
  // --- atmosphere ---
  | "waterfall"
  | "cloud"
  | "mist"
  // --- terrain + biome detail (world redesign) ---
  | "rock-large"
  | "cliff"
  | "alpine-shrub"
  | "dry-grass"
  | "wildflower"
  | "log-pile"
  | "stump"
  | "cobble"
  | "gravel"
  // --- river infrastructure ---
  | "water-gauge"
  | "dock"
  // --- town infrastructure ---
  | "sorting-station"
  | "awning"
  | "crate-stack"
  | "basket"
  | "market-umbrella"
  // --- energy facility ---
  | "solar-mast"
  | "battery-unit"
  // --- ancient valley ---
  | "obelisk"
  | "giant-root"
  | "stone-wall";

/** Visual biome identity. Drives vegetation defaults and the wildlife layer. */
export type StoryBiomeId =
  | "farmland"
  | "rainforest"
  | "riverland"
  | "townland"
  | "highland"
  | "ancient";

export interface StoryProp {
  kind: StoryPropKind;
  /** Tile column (left edge for multi-tile props). */
  x: number;
  /** Tile row of the foot/bottom edge. */
  y: number;
  /** Tile width; defaults per kind. */
  w?: number;
  /** Tile footprint height; defaults per kind. */
  h?: number;
  /** 0-based texture variant. */
  variant?: number;
  /** Visual scale multiplier (visual only; collision stays at base). */
  scale?: number;
  /** Override the kind's default collision behaviour. */
  collide?: boolean;
  /**
   * Ground decor: drawn with scroll-lain depth below every actor so it never
   * occludes the player or covers an interactable prompt.
   */
  ground?: boolean;
  /** Added by `expandStoryRegionMap` (procedural detail, not hand-authored). */
  scattered?: boolean;
}

/** Axis-aligned rect (tiles) where a bridge makes water walkable. */
export interface StoryBridge {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StoryRegionMap {
  regionId: StoryRegionId;
  episodeId: string;
  tileSize: number;
  cols: number;
  rows: number;
  /** Visual biome identity (vegetation defaults + wildlife theme). */
  biome: StoryBiomeId;
  palette: {
    ground: number;
    groundAlt: number;
    path: number;
    water: number;
    wall: number;
    accent: number;
  };
  spawn: { tileX: number; tileY: number; facing: StoryFacing };
  blockers: StoryBlock[];
  water: StoryBlock[];
  /** Bridges that cut walkable corridors through water blocks. */
  bridges: StoryBridge[];
  /** Dirt/stone path rects drawn over the grass (tiles). */
  paths: StoryBlock[];
  /** World-density props (village detail, landmarks, decor). */
  props: StoryProp[];
  /** Named places for the minimap / HUD. */
  landmarks: StoryLandmark[];
  interactables: StoryInteractableDefinition[];
  discoveryZones: StoryDiscoveryZone[];
  exits: StoryRegionExit[];
  ambient: string;
}

function border(cols: number, rows: number, thickness = 1): StoryBlock[] {
  return [
    { x: 0, y: 0, w: cols, h: thickness, kind: "wall" },
    { x: 0, y: rows - thickness, w: cols, h: thickness, kind: "wall" },
    { x: 0, y: 0, w: thickness, h: rows, kind: "wall" },
    { x: cols - thickness, y: 0, w: thickness, h: rows, kind: "wall" },
  ];
}

function rect(x: number, y: number, w: number, h: number, kind: StoryBlock["kind"]): StoryBlock {
  return { x, y, w, h, kind };
}

const GREENHAVEN: StoryRegionMap = {
  regionId: "greenhaven-village",
  episodeId: "ep-prologue",
  tileSize: STORY_TILE_SIZE,
  cols: 40,
  rows: 30,
  biome: "farmland",
  palette: { ground: 0xcfe6b8, groundAlt: 0xbfdca6, path: 0xe6d9b0, water: 0x6fb3d8, wall: 0x8a6a4a, accent: 0x7ab04a },
  spawn: { tileX: 20, tileY: 16, facing: "down" },
  blockers: [
    ...border(40, 30),
    rect(6, 8, 5, 4, "building"),
    rect(27, 7, 6, 4, "building"),
    rect(9, 20, 3, 3, "tree"),
    rect(30, 21, 3, 3, "tree"),
    rect(22, 22, 4, 2, "rock"),
    rect(17, 6, 2, 2, "building"),
  ],
  water: [rect(2, 24, 36, 4, "water")],
  bridges: [{ x: 19, y: 23, w: 3, h: 5 }],
  paths: [
    rect(19, 8, 2, 6, "path"),
    rect(20, 16, 2, 8, "path"),
    rect(2, 11, 36, 1, "path"),
    rect(8, 15, 24, 1, "path"),
  ],
  props: [
    // Homes framing the village (existing building blockers stay the large houses).
    { kind: "house-small", x: 3, y: 7, w: 3, h: 3, variant: 0 },
    { kind: "house-small", x: 33, y: 6, w: 3, h: 3, variant: 1 },
    { kind: "house-small", x: 12, y: 9, w: 3, h: 3, variant: 2 },
    { kind: "house-small", x: 32, y: 19, w: 3, h: 3, variant: 1 },
    // Market square dressing around the Alun-Alun (centre stays open).
    { kind: "stall", x: 15, y: 13, w: 2, h: 2, variant: 0 },
    { kind: "stall", x: 24, y: 13, w: 2, h: 2, variant: 1 },
    { kind: "bench", x: 18, y: 12, w: 2, h: 1 },
    { kind: "bench", x: 22, y: 17, w: 2, h: 1 },
    { kind: "sign", x: 21, y: 13 },
    { kind: "board", x: 19, y: 11, w: 2, h: 1 },
    { kind: "lamp", x: 17, y: 16 },
    { kind: "lamp", x: 23, y: 16 },
    // Old well landmark (collectible stays on the free tile north of it).
    { kind: "well", x: 34, y: 14, w: 2, h: 2 },
    // Kitchen gardens west and east, with a fence + gate entrance.
    { kind: "garden-bed", x: 4, y: 16, w: 3, h: 2, variant: 0 },
    { kind: "garden-bed", x: 35, y: 17, w: 3, h: 2, variant: 1 },
    { kind: "fence", x: 4, y: 14, w: 1, h: 1 },
    { kind: "gate", x: 5, y: 14 },
    { kind: "fence", x: 6, y: 14, w: 1, h: 1 },
    { kind: "hedge", x: 35, y: 15, w: 3, h: 1 },
    // Goods stacked by the big houses.
    { kind: "crate", x: 11, y: 12 },
    { kind: "barrel", x: 11, y: 13 },
    { kind: "crate", x: 27, y: 11 },
    { kind: "barrel", x: 28, y: 11 },
    // Greenery: shade trees, shrubs and flower patches.
    { kind: "tree-large", x: 2, y: 10 },
    { kind: "tree-large", x: 37, y: 9 },
    { kind: "tree-large", x: 24, y: 5 },
    { kind: "tree-large", x: 10, y: 4 },
    { kind: "tree-large", x: 36, y: 22 },
    { kind: "tree-small", x: 5, y: 22 },
    { kind: "tree-small", x: 15, y: 19 },
    { kind: "bush", x: 12, y: 13 },
    { kind: "bush", x: 29, y: 10 },
    { kind: "bush", x: 7, y: 19 },
    { kind: "flowers", x: 18, y: 18, w: 2, h: 1 },
    { kind: "flowers", x: 22, y: 9, w: 2, h: 1 },
    { kind: "flowers", x: 8, y: 13, w: 1, h: 1 },
    { kind: "flowers", x: 28, y: 15, w: 1, h: 1 },
    // Riverbank detail + bridge lanterns.
    { kind: "rock-cluster", x: 36, y: 23, w: 2, h: 1 },
    { kind: "rock-cluster", x: 3, y: 23, w: 2, h: 1 },
    { kind: "lamp", x: 18, y: 23 },
    { kind: "lamp", x: 22, y: 23 },
    // Named-location landmarks: the exact clue the player inspects, plus the
    // east gateway that leads on to Whispering Woods.
    { kind: "silt-mound", x: 12, y: 23, w: 2, ground: true },
    { kind: "algae-patch", x: 5, y: 23, w: 2, ground: true },
    { kind: "river-foam", x: 25, y: 25, w: 2, ground: true },
    { kind: "arch-gate", x: 37, y: 17, w: 3, h: 2 },
    // --- farmland biome detail -------------------------------------------
    { kind: "palm", x: 1, y: 5 },
    { kind: "palm", x: 38, y: 3 },
    { kind: "banana", x: 13, y: 4 },
    { kind: "banana", x: 26, y: 4 },
    { kind: "bamboo", x: 33, y: 12 },
    { kind: "haystack", x: 7, y: 18 },
    { kind: "haystack", x: 31, y: 13 },
    { kind: "cart", x: 13, y: 17, w: 2, h: 1 },
    { kind: "planter", x: 18, y: 9, w: 2, h: 1 },
    { kind: "planter", x: 25, y: 18, w: 2, h: 1 },
    { kind: "pot", x: 9, y: 12 },
    { kind: "pot", x: 28, y: 17 },
    { kind: "signpost", x: 19, y: 14 },
    { kind: "flowering-bush", x: 30, y: 14, ground: true },
    { kind: "flowering-bush", x: 9, y: 16, ground: true },
    { kind: "reed", x: 10, y: 23, w: 2, h: 1, ground: true },
    { kind: "reed", x: 16, y: 23, w: 2, h: 1, ground: true },
    { kind: "reed", x: 28, y: 23, w: 2, h: 1, ground: true },
    { kind: "fern-cluster", x: 6, y: 18, ground: true },
    { kind: "fern-cluster", x: 34, y: 21, ground: true },
    { kind: "moss-rock", x: 4, y: 21, ground: true },
    { kind: "flowers", x: 15, y: 18, w: 1, h: 1 },
  ],
  landmarks: [
    { id: "greenhaven-market-square", label: "Alun-Alun Desa", x: 20, y: 12 },
    { id: "greenhaven-riverbank", label: "Tepian Sungai", x: 20, y: 21 },
    { id: "greenhaven-old-well", label: "Sumur Lama", x: 34, y: 12 },
    { id: "greenhaven-village-hall", label: "Balai Desa", x: 20, y: 13 },
  ],
  interactables: [
    { id: "aruna", kind: "npc", x: 20 * 32, y: 14 * 32, label: "Aruna", prompt: "Bicara dengan Aruna", characterId: "aruna", dialogueId: "dlg-aruna" },
    { id: "rangga", kind: "npc", x: 16 * 32, y: 11 * 32, label: "Pak Rangga", prompt: "Bicara dengan Pak Rangga", characterId: "rangga", dialogueId: "dlg-rangga" },
    { id: "tari", kind: "npc", x: 26 * 32, y: 12 * 32, label: "Bu Tari", prompt: "Bicara dengan Bu Tari", characterId: "tari", dialogueId: "dlg-tari" },
    { id: "tiko", kind: "npc", x: 12 * 32, y: 17 * 32, label: "Tiko", prompt: "Bicara dengan Tiko", characterId: "tiko", dialogueId: "dlg-tiko" },
    { id: "clue-river-silt", kind: "inspect", x: 13 * 32, y: 21 * 32, label: "Endapan Lumpur", prompt: "Periksa endapan lumpur", dialogueId: "dlg-clue-silt" },
    { id: "clue-river-foam", kind: "inspect", x: 26 * 32, y: 21 * 32, label: "Busa Sungai", prompt: "Periksa busa sungai", dialogueId: "dlg-clue-foam" },
    { id: "collect-doc-notice", kind: "collect", x: 8 * 32, y: 15 * 32, label: "Pengumuman Desa", prompt: "Ambil pengumuman", collectibleId: "doc-greenhaven-notice" },
    { id: "collect-compass", kind: "collect", x: 30 * 32, y: 17 * 32, label: "Kompas Tua", prompt: "Ambil kompas", collectibleId: "relic-old-compass" },
    { id: "collect-moss", kind: "collect", x: 6 * 32, y: 22 * 32, label: "Lumut Air", prompt: "Ambil contoh lumut", collectibleId: "nature-moss-sample" },
    { id: "collect-well-memory", kind: "collect", x: 34 * 32, y: 12 * 32, label: "Kenangan Sumur", prompt: "Periksa kenangan sumur", collectibleId: "memory-fragment-well" },
  ],
  discoveryZones: [
    { id: "greenhaven-market-square", label: "Alun-Alun Desa", x: 20 * 32, y: 12 * 32, radius: 70 },
    { id: "greenhaven-riverbank", label: "Tepian Sungai", x: 20 * 32, y: 21 * 32, radius: 80 },
    { id: "greenhaven-old-well", label: "Sumur Lama", x: 34 * 32, y: 12 * 32, radius: 60 },
  ],
  exits: [
    {
      id: "exit-greenhaven-woods",
      label: "Jalan ke Whispering Woods",
      x: 39 * 32,
      y: 16 * 32,
      radius: 60,
      toRegionId: "whispering-woods",
      toEpisodeId: "ep-woods",
      requires: [
        { type: "flag-is-set", flag: "prologue-complete" },
        { type: "region-is-unlocked", regionId: "whispering-woods" },
      ],
    },
  ],
  ambient: "Greenhaven Village — sungai kecil desa",
};

/**
 * Whispering Woods — redesigned as three readable clearings joined by trails.
 *
 *   1. WEST  — Ranger Station (Nara) on the old trail, reached from Greenhaven.
 *   2. CENTRE — Whispering Clearing with the diseased trees and the habitat
 *      corridor; the two mandatory inspections sit here.
 *   3. EAST  — the crossing to Silverstream, gated by a wooden arch.
 *
 * The forest reads as a forest: layered canopy on every edge, a winding
 * footpath, ferns/mushrooms/roots as ground detail, and the sick trees
 * visually distinct from healthy canopy so the clue is legible at a glance.
 */
const WOODS: StoryRegionMap = {
  regionId: "whispering-woods",
  episodeId: "ep-woods",
  tileSize: STORY_TILE_SIZE,
  cols: 44,
  rows: 32,
  biome: "rainforest",
  palette: { ground: 0xa8cf96, groundAlt: 0x93c184, path: 0xc7b184, water: 0x5fa8b8, wall: 0x4c3a28, accent: 0x3f7a4a },
  spawn: { tileX: 3, tileY: 16, facing: "right" },
  blockers: [
    ...border(44, 32),
    // Forest mass, deliberately broken so the trails stay open.
    rect(6, 5, 5, 5, "tree"),
    rect(13, 3, 7, 4, "tree"),
    rect(22, 6, 6, 5, "tree"),
    rect(31, 4, 8, 5, "tree"),
    rect(6, 21, 6, 6, "tree"),
    rect(15, 24, 6, 5, "tree"),
    rect(24, 22, 6, 6, "tree"),
    rect(33, 20, 7, 8, "tree"),
    rect(12, 12, 3, 3, "tree"),
    rect(27, 13, 3, 3, "tree"),
    rect(37, 12, 3, 3, "tree"),
    // Mossy boulders inside the clearing.
    rect(18, 17, 2, 2, "rock"),
    rect(24, 19, 2, 2, "rock"),
  ],
  water: [rect(19, 28, 22, 3, "water")],
  bridges: [{ x: 27, y: 27, w: 3, h: 5 }],
  paths: [
    // Main west-to-east trail (spawn → clearing → east gate).
    rect(2, 16, 36, 1, "path"),
    // Spur to the sick trees (north) and to the hidden corridor (south).
    rect(16, 12, 1, 5, "path"),
    rect(29, 16, 1, 6, "path"),
    // Link from the south corridor to the bridge.
    rect(28, 21, 1, 6, "path"),
  ],
  props: [
    // --- Ranger Station (west) ---------------------------------------------
    { kind: "house-small", x: 2, y: 12, w: 3, h: 3, variant: 2 },
    { kind: "sign", x: 5, y: 15 },
    { kind: "bench", x: 8, y: 15, w: 2, h: 1 },
    { kind: "crate", x: 5, y: 12 },
    { kind: "barrel", x: 6, y: 12 },
    { kind: "lamp", x: 9, y: 14 },
    { kind: "logbook", x: 9, y: 17, ground: true },
    // --- Whispering Clearing (centre) --------------------------------------
    // Diseased trees: the reason the forest is failing.
    { kind: "sick-tree", x: 17, y: 10 },
    { kind: "sick-tree", x: 21, y: 9, scale: 0.9 },
    { kind: "sick-tree", x: 25, y: 11, scale: 0.85 },
    { kind: "fallen-log", x: 20, y: 14, w: 3, h: 1, ground: true },
    { kind: "roots", x: 23, y: 15, ground: true },
    { kind: "roots", x: 15, y: 18, ground: true },
    // Habitat corridor floor: a worn animal track through the ferns.
    { kind: "fallen-log", x: 27, y: 20, w: 2, h: 1, ground: true },
    { kind: "mushrooms", x: 18, y: 20, ground: true },
    { kind: "mushrooms", x: 30, y: 19, ground: true, variant: 1 },
    { kind: "fern", x: 14, y: 17, ground: true },
    { kind: "fern", x: 26, y: 17, ground: true, variant: 1 },
    { kind: "fern", x: 20, y: 18, ground: true, variant: 2 },
    { kind: "fern", x: 31, y: 14, ground: true },
    // --- East crossing -----------------------------------------------------
    { kind: "arch-gate", x: 39, y: 17, w: 3, h: 2 },
    { kind: "lamp", x: 38, y: 15 },
    { kind: "sign", x: 40, y: 19 },
    { kind: "river-foam", x: 26, y: 28, w: 2, h: 1, ground: true },
    { kind: "algae-patch", x: 33, y: 28, w: 2, h: 1, ground: true },
    // --- Layered forest edge (canopy + understory) -------------------------
    { kind: "tree-large", x: 4, y: 6 },
    { kind: "tree-large", x: 9, y: 4 },
    { kind: "tree-large", x: 16, y: 2 },
    { kind: "tree-large", x: 21, y: 4 },
    { kind: "tree-large", x: 29, y: 3 },
    { kind: "tree-large", x: 35, y: 2 },
    { kind: "tree-large", x: 41, y: 6 },
    { kind: "tree-large", x: 3, y: 22 },
    { kind: "tree-large", x: 8, y: 27 },
    { kind: "tree-large", x: 14, y: 22 },
    { kind: "tree-large", x: 20, y: 26 },
    { kind: "tree-large", x: 25, y: 24 },
    { kind: "tree-large", x: 33, y: 27 },
    { kind: "tree-large", x: 41, y: 24 },
    { kind: "tree-small", x: 7, y: 12 },
    { kind: "tree-small", x: 12, y: 9 },
    { kind: "tree-small", x: 23, y: 7 },
    { kind: "tree-small", x: 30, y: 9 },
    { kind: "tree-small", x: 34, y: 14 },
    { kind: "tree-small", x: 11, y: 20 },
    { kind: "tree-small", x: 22, y: 21 },
    { kind: "tree-small", x: 38, y: 21 },
    { kind: "bush", x: 6, y: 16 },
    { kind: "bush", x: 13, y: 16 },
    { kind: "bush", x: 19, y: 15 },
    { kind: "bush", x: 28, y: 16 },
    { kind: "bush", x: 35, y: 17 },
    { kind: "bush", x: 17, y: 23 },
    { kind: "flowers", x: 10, y: 17, w: 2, h: 1 },
    { kind: "flowers", x: 24, y: 16, w: 2, h: 1 },
    { kind: "flowers", x: 32, y: 16, w: 2, h: 1 },
    { kind: "rock-cluster", x: 4, y: 19, w: 2, h: 1 },
    { kind: "rock-cluster", x: 36, y: 25, w: 2, h: 1 },
    // Canopy shade pools the player walks under (ground depth).
    { kind: "canopy-shadow", x: 15, y: 8, w: 4, h: 2, ground: true },
    { kind: "canopy-shadow", x: 26, y: 25, w: 4, h: 2, ground: true },
    { kind: "canopy-shadow", x: 8, y: 25, w: 3, h: 2, ground: true },
    // --- rainforest biome detail -----------------------------------------
    { kind: "bamboo", x: 14, y: 7 },
    { kind: "bamboo", x: 30, y: 6 },
    { kind: "bamboo", x: 10, y: 24 },
    { kind: "banana", x: 36, y: 8 },
    { kind: "banana", x: 7, y: 9 },
    { kind: "ancient-tree", x: 40, y: 10 },
    { kind: "ancient-tree", x: 2, y: 26 },
    { kind: "vine", x: 19, y: 11, ground: true },
    { kind: "vine", x: 28, y: 14, ground: true },
    { kind: "fern-cluster", x: 12, y: 15, ground: true },
    { kind: "fern-cluster", x: 32, y: 18, ground: true },
    { kind: "fern-cluster", x: 18, y: 22, ground: true },
    { kind: "moss-rock", x: 7, y: 19, ground: true },
    { kind: "moss-rock", x: 34, y: 24, ground: true },
    { kind: "mushrooms", x: 22, y: 20, ground: true, variant: 2 },
    { kind: "flowers", x: 15, y: 14, w: 1, h: 1 },
    { kind: "canopy-shadow", x: 33, y: 11, w: 3, h: 2, ground: true },
    { kind: "canopy-shadow", x: 6, y: 20, w: 3, h: 2, ground: true },
  ],
  landmarks: [
    { id: "woods-ranger-station", label: "Pos Peneliti", x: 4, y: 16 },
    { id: "woods-old-trail", label: "Jalur Lama", x: 12, y: 16 },
    { id: "woods-sick-tree", label: "Pohon Sakit", x: 21, y: 10 },
    { id: "woods-hidden-grove", label: "Koridor Hewan Tersembunyi", x: 29, y: 21 },
  ],
  interactables: [
    { id: "nara", kind: "npc", x: 7 * 32, y: 16 * 32, label: "Nara", prompt: "Bicara dengan Nara", characterId: "nara", dialogueId: "dlg-nara" },
    { id: "woods-sick-tree", kind: "inspect", x: 21 * 32, y: 10 * 32, label: "Pohon Sakit", prompt: "Periksa pohon sakit", dialogueId: "dlg-woods-sick-tree" },
    { id: "woods-hidden-grove", kind: "inspect", x: 29 * 32, y: 21 * 32, label: "Koridor Tersembunyi", prompt: "Periksa koridor hewan" },
    { id: "collect-woods-logbook", kind: "collect", x: 13 * 32, y: 17 * 32, label: "Buku Catatan Hutan", prompt: "Ambil buku catatan", collectibleId: "document-woods-logbook" },
  ],
  discoveryZones: [
    { id: "woods-ranger-station", label: "Pos Peneliti", x: 4 * 32, y: 16 * 32, radius: 70 },
    { id: "woods-old-trail", label: "Jalur Lama", x: 12 * 32, y: 16 * 32, radius: 70 },
    { id: "woods-sick-tree", label: "Pohon Sakit", x: 21 * 32, y: 11 * 32, radius: 70 },
    { id: "woods-hidden-grove", label: "Koridor Hewan Tersembunyi", x: 29 * 32, y: 21 * 32, radius: 70 },
  ],
  exits: [
    { id: "exit-woods-greenhaven", label: "Kembali ke Greenhaven", x: 32, y: 16 * 32, radius: 60, toRegionId: "greenhaven-village", toEpisodeId: "ep-prologue" },
    {
      id: "exit-woods-river",
      label: "Jalan ke Silverstream",
      x: 42 * 32,
      y: 16 * 32,
      radius: 64,
      toRegionId: "silverstream-river",
      toEpisodeId: "ep-river",
      requires: [
        { type: "flag-is-set", flag: "woods-complete" },
        { type: "region-is-unlocked", regionId: "silverstream-river" },
      ],
    },
  ],
  ambient: "Whispering Woods — hutan berkeanekaragaman tinggi",
};

const RIVER: StoryRegionMap = {
  regionId: "silverstream-river",
  episodeId: "ep-river",
  tileSize: STORY_TILE_SIZE,
  cols: 44,
  rows: 30,
  biome: "riverland",
  palette: { ground: 0xc8e2d0, groundAlt: 0xb4d8bf, path: 0xe0d4ac, water: 0x4f8fb0, wall: 0x6a6a72, accent: 0x4f8fb0 },
  spawn: { tileX: 3, tileY: 9, facing: "right" },
  blockers: [...border(44, 30), rect(6, 6, 4, 3, "rock"), rect(34, 21, 5, 3, "rock"), rect(16, 22, 4, 3, "building")],
  water: [rect(2, 12, 40, 6, "water")],
  bridges: [
    { x: 8, y: 11, w: 3, h: 8 },
    { x: 30, y: 11, w: 3, h: 8 },
  ],
  paths: [
    rect(1, 10, 42, 1, "path"),
    rect(1, 19, 42, 2, "path"),
  ],
  props: [
    // Boathouse on the south-east bank.
    { kind: "house-small", x: 39, y: 20, w: 3, h: 3, variant: 0 },
    { kind: "barrel", x: 38, y: 21 },
    { kind: "crate", x: 38, y: 22 },
    // Sampling benches, signs and gauge board at the two stations.
    { kind: "bench", x: 12, y: 19, w: 2, h: 1 },
    { kind: "sign", x: 9, y: 19 },
    { kind: "board", x: 29, y: 9, w: 2, h: 1 },
    // Keep downstream sampling approach open; bench sits above the shore path.
    { kind: "bench", x: 35, y: 17, w: 2, h: 1 },
    // Bank fences and bridge lanterns.
    { kind: "fence", x: 18, y: 18, w: 3, h: 1 },
    { kind: "fence", x: 24, y: 18, w: 2, h: 1 },
    { kind: "lamp", x: 7, y: 11 },
    { kind: "lamp", x: 11, y: 11 },
    { kind: "lamp", x: 11, y: 18 },
    { kind: "lamp", x: 29, y: 18 },
    // Bank greenery and rocks.
    { kind: "tree-large", x: 3, y: 7 },
    { kind: "tree-large", x: 12, y: 9 },
    { kind: "tree-large", x: 38, y: 8 },
    { kind: "tree-large", x: 41, y: 20 },
    { kind: "tree-large", x: 24, y: 21 },
    { kind: "tree-small", x: 9, y: 9 },
    { kind: "tree-small", x: 15, y: 20 },
    { kind: "tree-small", x: 27, y: 10 },
    { kind: "tree-small", x: 39, y: 21 },
    { kind: "bush", x: 4, y: 18 },
    { kind: "bush", x: 14, y: 11 },
    { kind: "bush", x: 24, y: 18 },
    { kind: "bush", x: 34, y: 11 },
    { kind: "flowers", x: 16, y: 19, w: 2, h: 1 },
    { kind: "flowers", x: 20, y: 19, w: 2, h: 1 },
    { kind: "flowers", x: 28, y: 19, w: 1, h: 1 },
    { kind: "rock-cluster", x: 7, y: 19, w: 2, h: 1 },
    { kind: "rock-cluster", x: 33, y: 18, w: 2, h: 1 },
    // --- riverland biome detail ------------------------------------------
    { kind: "waterfall", x: 5, y: 13, w: 2, h: 1, ground: true },
    { kind: "waterfall", x: 39, y: 14, w: 2, h: 1, ground: true },
    { kind: "reed", x: 3, y: 18, w: 2, h: 1, ground: true },
    { kind: "reed", x: 15, y: 18, w: 2, h: 1, ground: true },
    { kind: "reed", x: 25, y: 18, w: 2, h: 1, ground: true },
    { kind: "reed", x: 40, y: 18, w: 2, h: 1, ground: true },
    { kind: "palm", x: 2, y: 16 },
    { kind: "palm", x: 42, y: 23 },
    { kind: "palm", x: 19, y: 8 },
    { kind: "fern-cluster", x: 13, y: 20, ground: true },
    { kind: "fern-cluster", x: 31, y: 20, ground: true },
    { kind: "moss-rock", x: 22, y: 19, ground: true },
    { kind: "flowers", x: 18, y: 20, w: 1, h: 1 },
    { kind: "flowers", x: 37, y: 20, w: 1, h: 1 },
    { kind: "signpost", x: 8, y: 9 },
  ],
  landmarks: [
    { id: "river-upstream", label: "Hulu Jernih", x: 10, y: 18 },
    { id: "river-downstream", label: "Hilir Keruh", x: 36, y: 19 },
  ],
  interactables: [
    { id: "sari", kind: "npc", x: 6 * 32, y: 10 * 32, label: "Dr. Sari", prompt: "Bicara dengan Dr. Sari", characterId: "sari", dialogueId: "dlg-sari" },
    { id: "river-sample-upstream", kind: "inspect", x: 10 * 32, y: 20 * 32, label: "Titik Hulu", prompt: "Ambil sampel hulu", dialogueId: "dlg-river-sample-up" },
    { id: "river-sample-downstream", kind: "inspect", x: 36 * 32, y: 19 * 32, label: "Titik Hilir", prompt: "Ambil sampel hilir", dialogueId: "dlg-river-sample-down" },
    { id: "collect-river-gauge", kind: "collect", x: 30 * 32, y: 8 * 32, label: "Alat Ukur Sungai", prompt: "Ambil alat ukur", collectibleId: "relic-river-gauge" },
  ],
  discoveryZones: [
    { id: "river-upstream", label: "Hulu Jernih", x: 10 * 32, y: 18 * 32, radius: 70 },
    { id: "river-downstream", label: "Hilir Keruh", x: 36 * 32, y: 18 * 32, radius: 70 },
  ],
  exits: [
    { id: "exit-river-woods", label: "Kembali ke Whispering Woods", x: 32, y: 15 * 32, radius: 60, toRegionId: "whispering-woods", toEpisodeId: "ep-woods" },
    {
      id: "exit-river-emberfield",
      label: "Jalan ke Emberfield",
      x: 43 * 32,
      y: 15 * 32,
      radius: 60,
      toRegionId: "emberfield-town",
      toEpisodeId: "ep-emberfield",
      requires: [
        { type: "flag-is-set", flag: "river-complete" },
        { type: "region-is-unlocked", regionId: "emberfield-town" },
      ],
    },
  ],
  ambient: "Silverstream River — sungai utama Verdantia",
};

const EMBERFIELD: StoryRegionMap = {
  regionId: "emberfield-town",
  episodeId: "ep-emberfield",
  tileSize: STORY_TILE_SIZE,
  cols: 42,
  rows: 32,
  biome: "townland",
  palette: { ground: 0xe6d2a8, groundAlt: 0xdcc48f, path: 0xc9a86a, water: 0x6fb3d8, wall: 0x9a5f3a, accent: 0xc58b3a },
  spawn: { tileX: 3, tileY: 16, facing: "right" },
  blockers: [
    ...border(42, 32),
    rect(7, 6, 5, 4, "building"),
    rect(16, 6, 5, 4, "building"),
    rect(27, 7, 6, 4, "building"),
    rect(9, 22, 5, 4, "building"),
    rect(28, 22, 6, 4, "building"),
    rect(20, 15, 3, 3, "rock"),
  ],
  water: [],
  bridges: [],
  paths: [rect(2, 15, 38, 2, "path"), rect(20, 11, 2, 8, "path")],
  props: [
    { kind: "house-small", x: 3, y: 7, w: 3, h: 3, variant: 0 },
    { kind: "house-small", x: 14, y: 7, w: 3, h: 3, variant: 1 },
    { kind: "stall", x: 22, y: 12, w: 2, h: 2 },
    { kind: "stall", x: 25, y: 12, w: 2, h: 2, variant: 1 },
    { kind: "board", x: 20, y: 11, w: 2, h: 1 },
    { kind: "bench", x: 18, y: 14, w: 2, h: 1 },
    { kind: "bench", x: 25, y: 14, w: 2, h: 1 },
    { kind: "lamp", x: 19, y: 15 },
    { kind: "lamp", x: 28, y: 15 },
    { kind: "crate", x: 12, y: 12 },
    { kind: "barrel", x: 13, y: 12 },
    { kind: "tree-large", x: 3, y: 18 },
    { kind: "tree-large", x: 36, y: 18 },
    { kind: "tree-small", x: 6, y: 12 },
    { kind: "tree-small", x: 34, y: 12 },
    { kind: "bush", x: 8, y: 15 },
    { kind: "bush", x: 32, y: 15 },
    { kind: "flowers", x: 17, y: 18, w: 2, h: 1 },
    { kind: "flowers", x: 27, y: 18, w: 2, h: 1 },
    { kind: "rock-cluster", x: 5, y: 25, w: 2, h: 1 },
    // --- townland biome detail -------------------------------------------
    { kind: "cart", x: 22, y: 17, w: 2, h: 1 },
    { kind: "pot", x: 16, y: 13 },
    { kind: "pot", x: 30, y: 13 },
    { kind: "planter", x: 17, y: 15, w: 2, h: 1 },
    { kind: "planter", x: 27, y: 15, w: 2, h: 1 },
    { kind: "chair", x: 19, y: 17 },
    { kind: "chair", x: 25, y: 17 },
    { kind: "table", x: 27, y: 13 },
    { kind: "trash-bin", x: 14, y: 12, variant: 0 },
    { kind: "trash-bin", x: 31, y: 16, variant: 1 },
    { kind: "trash-bin", x: 10, y: 15, variant: 2 },
    { kind: "signpost", x: 20, y: 14 },
    { kind: "haystack", x: 7, y: 13 },
    { kind: "flowering-bush", x: 35, y: 15, ground: true },
    { kind: "flowering-bush", x: 4, y: 21, ground: true },
    { kind: "flowers", x: 12, y: 17, w: 2, h: 1 },
    { kind: "flowers", x: 33, y: 19, w: 2, h: 1 },
  ],
  landmarks: [{ id: "emberfield-market", label: "Pasar Emberfield", x: 20, y: 12 }],
  interactables: [
    { id: "suri", kind: "npc", x: 14 * 32, y: 13 * 32, label: "Bu Suri", prompt: "Bicara dengan Bu Suri", characterId: "suri", dialogueId: "dlg-suri" },
    { id: "emberfield-sorting-bin", kind: "inspect", x: 22 * 32, y: 14 * 32, label: "Tempat Pemilahan", prompt: "Periksa tempat pemilahan", dialogueId: "dlg-emberfield-sorting" },
    { id: "collect-emberfield-seed", kind: "collect", x: 30 * 32, y: 18 * 32, label: "Benih Lokal", prompt: "Ambil benih lokal", collectibleId: "nature-emberfield-seed" },
  ],
  discoveryZones: [{ id: "emberfield-market", label: "Pasar Emberfield", x: 20 * 32, y: 12 * 32, radius: 80 }],
  exits: [
    { id: "exit-emberfield-river", label: "Kembali ke Silverstream", x: 32, y: 16 * 32, radius: 60, toRegionId: "silverstream-river", toEpisodeId: "ep-river" },
    {
      id: "exit-emberfield-sunpeak",
      label: "Jalan ke Sunpeak",
      x: 41 * 32,
      y: 16 * 32,
      radius: 60,
      toRegionId: "sunpeak-highlands",
      toEpisodeId: "ep-sunpeak",
      requires: [
        { type: "flag-is-set", flag: "emberfield-complete" },
        { type: "region-is-unlocked", regionId: "sunpeak-highlands" },
      ],
    },
  ],
  ambient: "Emberfield Town — kota pasar dan daur ulang",
};

const SUNPEAK: StoryRegionMap = {
  regionId: "sunpeak-highlands",
  episodeId: "ep-sunpeak",
  tileSize: STORY_TILE_SIZE,
  cols: 42,
  rows: 30,
  biome: "highland",
  palette: { ground: 0xe8dcae, groundAlt: 0xd8c98c, path: 0xc9b072, water: 0x6fb3d8, wall: 0x8a7a5a, accent: 0xd0a94a },
  spawn: { tileX: 3, tileY: 15, facing: "right" },
  blockers: [...border(42, 30), rect(8, 6, 4, 3, "rock"), rect(20, 8, 5, 4, "rock"), rect(30, 18, 5, 4, "rock"), rect(14, 20, 4, 3, "rock")],
  water: [],
  bridges: [],
  paths: [rect(2, 15, 38, 2, "path"), rect(20, 11, 2, 8, "path")],
  props: [
    { kind: "house-small", x: 3, y: 8, w: 3, h: 3, variant: 1 },
    { kind: "house-small", x: 34, y: 8, w: 3, h: 3, variant: 2 },
    { kind: "solar-panel", x: 23, y: 10, w: 4, h: 2 },
    { kind: "board", x: 20, y: 12, w: 2, h: 1 },
    { kind: "bench", x: 17, y: 14, w: 2, h: 1 },
    { kind: "lamp", x: 19, y: 15 },
    { kind: "lamp", x: 28, y: 15 },
    { kind: "tree-large", x: 4, y: 19 },
    { kind: "tree-large", x: 37, y: 20 },
    { kind: "tree-small", x: 10, y: 12 },
    { kind: "tree-small", x: 31, y: 13 },
    { kind: "bush", x: 13, y: 18 },
    { kind: "bush", x: 30, y: 18 },
    { kind: "rock-cluster", x: 7, y: 24, w: 2, h: 1 },
    { kind: "rock-cluster", x: 34, y: 24, w: 2, h: 1 },
    // --- highland biome detail -------------------------------------------
    { kind: "pine", x: 5, y: 6 },
    { kind: "pine", x: 15, y: 6 },
    { kind: "pine", x: 27, y: 5 },
    { kind: "pine", x: 38, y: 6 },
    { kind: "pine", x: 9, y: 22 },
    { kind: "pine", x: 31, y: 22 },
    { kind: "moss-rock", x: 13, y: 14, ground: true },
    { kind: "moss-rock", x: 36, y: 14, ground: true },
    { kind: "haystack", x: 8, y: 17 },
    { kind: "haystack", x: 33, y: 17 },
    { kind: "cart", x: 24, y: 16, w: 2, h: 1 },
    { kind: "signpost", x: 20, y: 15 },
    { kind: "planter", x: 17, y: 19, w: 2, h: 1 },
    { kind: "flowers", x: 12, y: 18, w: 2, h: 1 },
    { kind: "flowers", x: 28, y: 19, w: 2, h: 1 },
    { kind: "mist", x: 10, y: 26, w: 4, h: 1, ground: true },
    { kind: "mist", x: 30, y: 8, w: 4, h: 1, ground: true },
    { kind: "cloud", x: 18, y: 3, w: 3, h: 1, ground: true },
    { kind: "cloud", x: 38, y: 12, w: 2, h: 1, ground: true },
  ],
  landmarks: [{ id: "sunpeak-ridge", label: "Punggungan Berangin", x: 22, y: 16 }],
  interactables: [
    { id: "bayu", kind: "npc", x: 6 * 32, y: 14 * 32, label: "Bayu", prompt: "Bicara dengan Bayu", characterId: "bayu", dialogueId: "dlg-bayu" },
    { id: "sunpeak-panel-site", kind: "inspect", x: 22 * 32, y: 12 * 32, label: "Lokasi Panel Surya", prompt: "Periksa lokasi panel", dialogueId: "dlg-sunpeak-panel-site" },
    { id: "collect-sunpeak-plan", kind: "collect", x: 30 * 32, y: 10 * 32, label: "Rencana Energi", prompt: "Ambil rencana energi", collectibleId: "document-sunpeak-plan" },
  ],
  discoveryZones: [{ id: "sunpeak-ridge", label: "Punggungan Berangin", x: 22 * 32, y: 16 * 32, radius: 80 }],
  exits: [
    { id: "exit-sunpeak-emberfield", label: "Kembali ke Emberfield", x: 32, y: 15 * 32, radius: 60, toRegionId: "emberfield-town", toEpisodeId: "ep-emberfield" },
    {
      id: "exit-sunpeak-sanctuary",
      label: "Jalan ke Forgotten Sanctuary",
      x: 41 * 32,
      y: 15 * 32,
      radius: 60,
      toRegionId: "forgotten-sanctuary",
      toEpisodeId: "ep-finale",
      requires: [
        { type: "flag-is-set", flag: "sunpeak-complete" },
        { type: "region-is-unlocked", regionId: "forgotten-sanctuary" },
      ],
    },
  ],
  ambient: "Sunpeak Highlands — dataran tinggi energi bersih",
};

const SANCTUARY: StoryRegionMap = {
  regionId: "forgotten-sanctuary",
  episodeId: "ep-finale",
  tileSize: STORY_TILE_SIZE,
  cols: 40,
  rows: 30,
  biome: "ancient",
  palette: { ground: 0xbcd8a8, groundAlt: 0xa8ca94, path: 0xd8cc9a, water: 0x6fb3d8, wall: 0x4a5a44, accent: 0x5a8b5a },
  spawn: { tileX: 4, tileY: 15, facing: "right" },
  blockers: [
    ...border(40, 30),
    rect(8, 6, 4, 4, "tree"),
    rect(24, 6, 5, 4, "tree"),
    rect(10, 21, 5, 4, "tree"),
    rect(26, 21, 5, 4, "tree"),
    rect(18, 13, 4, 4, "rock"),
  ],
  water: [rect(15, 25, 12, 2, "water")],
  bridges: [{ x: 20, y: 24, w: 2, h: 4 }],
  paths: [rect(2, 15, 30, 2, "path"), rect(20, 13, 2, 3, "path"), rect(20, 24, 2, 1, "path")],
  props: [
    { kind: "house-small", x: 3, y: 8, w: 3, h: 3, variant: 2 },
    { kind: "house-small", x: 34, y: 9, w: 3, h: 3, variant: 0 },
    { kind: "house-small", x: 33, y: 24, w: 3, h: 3, variant: 1 },
    { kind: "well", x: 6, y: 19, w: 2, h: 2 },
    { kind: "board", x: 18, y: 13, w: 2, h: 1 },
    { kind: "bench", x: 17, y: 17, w: 2, h: 1 },
    { kind: "bench", x: 24, y: 17, w: 2, h: 1 },
    { kind: "lamp", x: 19, y: 24 },
    { kind: "lamp", x: 23, y: 24 },
    { kind: "tree-large", x: 4, y: 11 },
    { kind: "tree-large", x: 30, y: 7 },
    { kind: "tree-large", x: 34, y: 19 },
    { kind: "tree-small", x: 12, y: 10 },
    { kind: "tree-small", x: 24, y: 20 },
    { kind: "bush", x: 10, y: 18 },
    { kind: "bush", x: 30, y: 18 },
    { kind: "flowers", x: 14, y: 17, w: 2, h: 1 },
    { kind: "flowers", x: 27, y: 17, w: 2, h: 1 },
    { kind: "rock-cluster", x: 29, y: 24, w: 2, h: 1 },
    // --- ancient-valley biome detail -------------------------------------
    { kind: "ancient-tree", x: 2, y: 12 },
    { kind: "ancient-tree", x: 38, y: 12 },
    { kind: "ancient-tree", x: 12, y: 4 },
    { kind: "ancient-tree", x: 27, y: 4 },
    { kind: "ruin-pillar", x: 16, y: 10 },
    { kind: "ruin-pillar", x: 24, y: 10, variant: 1 },
    { kind: "ruin-pillar", x: 12, y: 18 },
    { kind: "ruin-wall", x: 9, y: 12, w: 3, h: 1 },
    { kind: "ruin-wall", x: 28, y: 12, w: 3, h: 1 },
    { kind: "standing-stone", x: 17, y: 19, ground: true },
    { kind: "standing-stone", x: 24, y: 19, ground: true },
    { kind: "statue", x: 20, y: 10 },
    { kind: "vine", x: 14, y: 9, ground: true },
    { kind: "vine", x: 26, y: 20, ground: true },
    { kind: "fern-cluster", x: 11, y: 16, ground: true },
    { kind: "fern-cluster", x: 29, y: 16, ground: true },
    { kind: "moss-rock", x: 6, y: 17, ground: true },
    { kind: "moss-rock", x: 35, y: 16, ground: true },
    { kind: "waterfall", x: 16, y: 26, w: 2, h: 1, ground: true },
    { kind: "mist", x: 6, y: 26, w: 4, h: 1, ground: true },
    { kind: "mist", x: 30, y: 6, w: 4, h: 1, ground: true },
    { kind: "flowers", x: 15, y: 14, w: 2, h: 1 },
    { kind: "flowers", x: 25, y: 14, w: 2, h: 1 },
  ],
  landmarks: [{ id: "sanctuary-heart", label: "Jantung Lembah", x: 20, y: 14 }],
  interactables: [
    { id: "penjaga", kind: "npc", x: 6 * 32, y: 14 * 32, label: "Penjaga Hutan", prompt: "Bicara dengan Penjaga", characterId: "penjaga", dialogueId: "dlg-penjaga" },
    { id: "sanctuary-heart", kind: "inspect", x: 20 * 32, y: 14 * 32, label: "Jantung Lembah", prompt: "Capai jantung lembah" },
    { id: "collect-sanctuary-stone", kind: "collect", x: 33 * 32, y: 20 * 32, label: "Batu Kenangan", prompt: "Periksa batu kenangan", collectibleId: "memory-sanctuary-stone" },
  ],
  discoveryZones: [{ id: "sanctuary-heart", label: "Jantung Lembah", x: 20 * 32, y: 14 * 32, radius: 90 }],
  exits: [
    { id: "exit-sanctuary-sunpeak", label: "Kembali ke Sunpeak", x: 32, y: 15 * 32, radius: 60, toRegionId: "sunpeak-highlands", toEpisodeId: "ep-sunpeak" },
  ],
  ambient: "The Forgotten Sanctuary — lembah tempat semua jalur bertemu",
};

/**
 * Per-region deterministic scatter. Hand-authored props above give each region
 * its composition; these lanes fill the open ground with biome-correct detail
 * so no region is a bare grass field. Counts are tuned to the density targets
 * in `.Storymode/COMPLETE_WORLD_REDESIGN_TRACKER.md`.
 */
const SCATTER_SPECS: Record<string, RegionScatterSpec> = {
  "greenhaven-village": {
    seed: 1101,
    ground: {
      target: 26,
      entries: [
        { kind: "flowers", weight: 3, ground: true, variantSpread: 3 },
        { kind: "wildflower", weight: 3, ground: true, variantSpread: 3 },
        { kind: "gravel", weight: 1, ground: true },
        { kind: "fern-cluster", weight: 2, ground: true },
        { kind: "moss-rock", weight: 2, ground: true },
        { kind: "flowering-bush", weight: 1, ground: true },
      ],
    },
    detail: {
      target: 12,
      entries: [
        { kind: "bush", weight: 3, variantSpread: 2 },
        { kind: "tree-small", weight: 2, variantSpread: 4, scale: 0.95 },
        { kind: "rock-large", weight: 2 },
        { kind: "stump", weight: 1 },
        { kind: "crate", weight: 1 },
        { kind: "planter", weight: 1 },
        { kind: "pot", weight: 1 },
        { kind: "haystack", weight: 1 },
      ],
    },
    shore: {
      target: 9,
      width: 2,
      entries: [
        { kind: "reed", weight: 4, ground: true },
        { kind: "moss-rock", weight: 2, ground: true },
        { kind: "rock-cluster", weight: 2 },
        { kind: "gravel", weight: 1, ground: true },
        { kind: "flowers", weight: 1, ground: true },
      ],
    },
  },
  "whispering-woods": {
    seed: 2202,
    ground: {
      target: 48,
      entries: [
        { kind: "fern", weight: 3, ground: true, variantSpread: 3 },
        { kind: "fern-cluster", weight: 3, ground: true },
        { kind: "mushrooms", weight: 2, ground: true, variantSpread: 3 },
        { kind: "vine", weight: 2, ground: true },
        { kind: "roots", weight: 2, ground: true },
        { kind: "moss-rock", weight: 2, ground: true },
        { kind: "canopy-shadow", weight: 2, ground: true },
        { kind: "wildflower", weight: 1, ground: true, variantSpread: 3 },
        { kind: "flowers", weight: 1, ground: true },
      ],
    },
    detail: {
      target: 18,
      entries: [
        { kind: "bush", weight: 3, variantSpread: 2 },
        { kind: "tree-small", weight: 2, variantSpread: 4 },
        { kind: "stump", weight: 1 },
        { kind: "log-pile", weight: 1 },
        { kind: "fallen-log", weight: 1, ground: true },
        { kind: "rock-large", weight: 2 },
        { kind: "bamboo", weight: 1 },
        { kind: "banana", weight: 1 },
      ],
    },
    canopy: {
      target: 22,
      entries: [
        { kind: "tree-large", weight: 5, variantSpread: 5 },
        { kind: "ancient-tree", weight: 2 },
        { kind: "bamboo", weight: 2 },
      ],
    },
  },
  "silverstream-river": {
    seed: 3303,
    ground: {
      target: 34,
      entries: [
        { kind: "reed", weight: 3, ground: true },
        { kind: "gravel", weight: 2, ground: true },
        { kind: "moss-rock", weight: 2, ground: true },
        { kind: "wildflower", weight: 2, ground: true, variantSpread: 3 },
        { kind: "flowers", weight: 2, ground: true },
        { kind: "fern-cluster", weight: 2, ground: true },
        { kind: "river-foam", weight: 1, ground: true },
      ],
    },
    detail: {
      target: 12,
      entries: [
        { kind: "palm", weight: 2, variantSpread: 1 },
        { kind: "tree-small", weight: 2, variantSpread: 4 },
        { kind: "rock-large", weight: 2 },
        { kind: "bush", weight: 2, variantSpread: 2 },
        { kind: "rock-cluster", weight: 1 },
      ],
    },
    shore: {
      target: 20,
      width: 2,
      entries: [
        { kind: "reed", weight: 4, ground: true },
        { kind: "moss-rock", weight: 2, ground: true },
        { kind: "rock-cluster", weight: 2 },
        { kind: "gravel", weight: 1, ground: true },
        { kind: "fern-cluster", weight: 1, ground: true },
        { kind: "wildflower", weight: 1, ground: true },
      ],
    },
  },
  "emberfield-town": {
    seed: 4404,
    ground: {
      target: 44,
      entries: [
        { kind: "cobble", weight: 3, ground: true },
        { kind: "gravel", weight: 2, ground: true },
        { kind: "flowers", weight: 2, ground: true, variantSpread: 3 },
        { kind: "wildflower", weight: 2, ground: true, variantSpread: 3 },
        { kind: "planter", weight: 2 },
        { kind: "pot", weight: 2 },
        { kind: "basket", weight: 1 },
      ],
    },
    detail: {
      target: 30,
      entries: [
        { kind: "tree-small", weight: 3, variantSpread: 4 },
        { kind: "bush", weight: 2, variantSpread: 2 },
        { kind: "crate", weight: 2 },
        { kind: "barrel", weight: 2 },
        { kind: "crate-stack", weight: 1 },
        { kind: "market-umbrella", weight: 2, variantSpread: 3 },
        { kind: "trash-bin", weight: 1, variantSpread: 3 },
        { kind: "bench", weight: 1 },
        { kind: "chair", weight: 2 },
        { kind: "table", weight: 2 },
        { kind: "lamp", weight: 1 },
        { kind: "awning", weight: 1, variantSpread: 3 },
      ],
    },
  },
  "sunpeak-highlands": {
    seed: 5505,
    ground: {
      target: 41,
      entries: [
        { kind: "dry-grass", weight: 3, ground: true, variantSpread: 3 },
        { kind: "alpine-shrub", weight: 3, ground: true },
        { kind: "wildflower", weight: 2, ground: true, variantSpread: 3 },
        { kind: "moss-rock", weight: 2, ground: true },
        { kind: "gravel", weight: 2, ground: true },
        { kind: "flowers", weight: 1, ground: true },
      ],
    },
    detail: {
      target: 20,
      entries: [
        { kind: "pine", weight: 3, scale: 1 },
        { kind: "rock-large", weight: 2 },
        { kind: "cliff", weight: 1 },
        { kind: "alpine-shrub", weight: 2 },
        { kind: "haystack", weight: 1 },
        { kind: "stump", weight: 1 },
      ],
    },
    canopy: {
      target: 12,
      entries: [
        { kind: "pine", weight: 4 },
        { kind: "tree-large", weight: 1, variantSpread: 5 },
      ],
    },
  },
  "forgotten-sanctuary": {
    seed: 6606,
    ground: {
      target: 38,
      entries: [
        { kind: "moss-rock", weight: 2, ground: true },
        { kind: "fern-cluster", weight: 2, ground: true },
        { kind: "vine", weight: 2, ground: true },
        { kind: "mushrooms", weight: 2, ground: true, variantSpread: 3 },
        { kind: "giant-root", weight: 1, ground: true },
        { kind: "wildflower", weight: 2, ground: true, variantSpread: 3 },
        { kind: "flowers", weight: 1, ground: true },
        { kind: "gravel", weight: 1, ground: true },
        { kind: "canopy-shadow", weight: 1, ground: true },
      ],
    },
    detail: {
      target: 18,
      entries: [
        { kind: "ancient-tree", weight: 3 },
        { kind: "ruin-pillar", weight: 2, variantSpread: 2 },
        { kind: "standing-stone", weight: 2 },
        { kind: "stone-wall", weight: 1 },
        { kind: "bush", weight: 1, variantSpread: 2 },
        { kind: "tree-small", weight: 1, variantSpread: 4 },
        { kind: "obelisk", weight: 1 },
      ],
    },
    canopy: {
      target: 16,
      entries: [
        { kind: "ancient-tree", weight: 4 },
        { kind: "tree-large", weight: 2, variantSpread: 5 },
      ],
    },
  },
};

export const STORY_REGION_MAPS: StoryRegionMap[] = [
  GREENHAVEN,
  WOODS,
  RIVER,
  EMBERFIELD,
  SUNPEAK,
  SANCTUARY,
].map((map) => expandStoryRegionMap(map, SCATTER_SPECS[map.regionId] ?? { seed: 1 }));

export const STORY_REGION_MAP_BY_ID: ReadonlyMap<string, StoryRegionMap> = new Map(
  STORY_REGION_MAPS.map((map) => [map.regionId, map]),
);

export function getStoryRegionMap(regionId: string): StoryRegionMap | undefined {
  return STORY_REGION_MAP_BY_ID.get(regionId);
}
