import type Phaser from "phaser";
import type { InteractableType } from "@/types";
import { RIVER_PATH as WORLD_RIVER_PATH } from "@/game/art/valleyGeography";
import {
  ISO,
  ISO_COLORS,
  isoBarrels,
  isoBench,
  isoBlock,
  isoBridge,
  isoCharacter,
  isoCylinder,
  isoEco,
  isoFlowers,
  isoGrassTufts,
  isoHouse,
  isoInfoBoard,
  isoRock,
  isoShadow,
  isoStreetLamp,
  isoTownHouse,
  isoTree,
  isoToScreen,
  isoWastePile,
  isoWaterTile,
  isoLabelChip,
  poly,
} from "@/game/art/iso";

/**
 * River District — Mission 01 playable level.
 *
 * Same isometric language as the world map: 64 × 32 tiles, 15 px elevation
 * steps, volumetric houses, a carved river with banks, a walkable bridge,
 * vegetation, props and per-object depth sorting. Gameplay uses grid-space
 * collision (water, building footprints, trees) and smooth screen-space
 * movement with a follow camera.
 */

export const VILLAGE_GRID = { cols: 34, rows: 26 } as const;

export const VILLAGE_ORIGIN = {
  x: (VILLAGE_GRID.rows * ISO.tileW) / 2 + 40,
  y: 150,
} as const;
export const VILLAGE_SIZE = {
  width: (VILLAGE_GRID.cols + VILLAGE_GRID.rows) * (ISO.tileW / 2) + 80,
  height: (VILLAGE_GRID.cols + VILLAGE_GRID.rows) * (ISO.tileH / 2) + 300,
} as const;

/**
 * River District level geometry is derived from the world map but scaled down
 * and slightly rotated for playability. The river keeps the same general curve
 * and the bridge sits on the same road crossing.
 */
const RIVER_PATH: Array<[number, number]> = WORLD_RIVER_PATH.map(([gx, gy]) => [
  (gx - 5.2) * 0.88 + 2.4,
  (gy - 5.4) * 0.86 + 5.2,
]);

const BRIDGE = { gx: 13.7, gy: 16 };

type TileKind = "grass" | "path" | "water" | "bridge" | "plaza" | "sand";

export interface VillageTile {
  gx: number;
  gy: number;
  kind: TileKind;
  height: number;
}

export interface VillageMap {
  tiles: VillageTile[][];
  origin: { x: number; y: number };
  blocked: Set<string>;
  project: (gx: number, gy: number) => { x: number; y: number };
  groundAt: (gx: number, gy: number) => { x: number; y: number };
  tileAt: (gx: number, gy: number) => VillageTile | undefined;
}

export interface Hotspot {
  id: string;
  type: InteractableType;
  label: string;
  prompt: string;
  /** Screen position used for proximity checks and prompts. */
  x: number;
  y: number;
  radius: number;
  once: boolean;
}

export interface VillageBuild {
  map: VillageMap;
  hotspots: Hotspot[];
  spawn: { x: number; y: number };
  npc: { x: number; y: number };
  eco: { x: number; y: number };
  waterCells: Array<{ x: number; y: number; phase: number }>;
  update: (time: number, delta: number) => void;
}

function distanceToPolyline(px: number, py: number, points: Array<[number, number]>): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
    best = Math.min(best, Math.hypot(px - (ax + dx * t), py - (ay + dy * t)));
  }
  return best;
}

export function keyOf(gx: number, gy: number): string {
  return `${Math.round(gx)},${Math.round(gy)}`;
}

export function buildVillageMap(): VillageMap {
  const tiles: VillageTile[][] = [];
  for (let gy = 0; gy < VILLAGE_GRID.rows; gy += 1) {
    const row: VillageTile[] = [];
    for (let gx = 0; gx < VILLAGE_GRID.cols; gx += 1) {
      const riverDistance = distanceToPolyline(gx, gy, RIVER_PATH);
      const beach = riverDistance < 1.75 && riverDistance >= 1.2;
      const onBridge = Math.abs(gx - BRIDGE.gx) < 1.85 && Math.abs(gy - BRIDGE.gy) < 1.15;
      const mainStreet = Math.abs(gy - 16) < 0.75 && gx > 3 && gx < 31;
      const crossStreet = Math.abs(gx - 21) < 0.7 && gy > 5 && gy < 24;
      const westLane = Math.abs(gy - 20.4) < 0.55 && gx > 4 && gx < 12.8;
      const northLane = Math.abs(gx - 8.2) < 0.6 && gy > 8 && gy < 21;
      const eastLane = Math.abs(gx - 27.2) < 0.6 && gy > 7 && gy < 23;
      const southLane = Math.abs(gy - 21.6) < 0.55 && gx > 21 && gx < 31.5;
      const plaza = Math.hypot(gx - 22.5, gy - 16.5) < 2.6;
      let kind: TileKind = "grass";
      let height = 1;
      if (riverDistance < 1.25) {
        kind = onBridge ? "bridge" : "water";
        height = onBridge ? 1 : 0;
      } else if (beach) {
        kind = "sand";
      } else if (plaza) {
        kind = "plaza";
      } else if (mainStreet || crossStreet || westLane || northLane || eastLane || southLane) {
        kind = "path";
      }
      row.push({ gx, gy, kind, height });
    }
    tiles.push(row);
  }

  const origin = { x: VILLAGE_ORIGIN.x, y: VILLAGE_ORIGIN.y };
  const blocked = new Set<string>();
  const map: VillageMap = {
    tiles,
    origin,
    blocked,
    project: (gx, gy) => isoToScreen(gx, gy, origin),
    groundAt: (gx, gy) => {
      const tile = tiles[Math.round(gy)]?.[Math.round(gx)];
      return isoToScreen(gx, gy, origin, (tile?.height ?? 1) * ISO.elevationStep);
    },
    tileAt: (gx, gy) => tiles[Math.round(gy)]?.[Math.round(gx)],
  };

  for (const row of tiles) {
    for (const tile of row) {
      if (tile.kind === "water") blocked.add(keyOf(tile.gx, tile.gy));
    }
  }
  return map;
}

/** Paints the ground, river, banks, streets and plaza. */
export function paintVillageTerrain(g: Phaser.GameObjects.Graphics, map: VillageMap): void {
  const center = map.project(VILLAGE_GRID.cols / 2, VILLAGE_GRID.rows / 2);
  g.fillStyle(0x2b5740, 0.07);
  g.fillEllipse(center.x, center.y + 190, 1350, 260);

  const tiles = map.tiles.flat().sort((a, b) => a.gx + a.gy - (b.gx + b.gy) || a.gx - b.gx);
  for (const tile of tiles) {
    const p = map.project(tile.gx, tile.gy);
    if (tile.kind === "water") {
      isoWaterTile(g, p.x, p.y, 0, tile.gx + tile.gy);
      continue;
    }
    const elevation = tile.height * ISO.elevationStep;
    const color =
      tile.kind === "path"
        ? (tile.gx + tile.gy) % 3 === 0
          ? ISO_COLORS.path
          : ISO_COLORS.pathDark
        : tile.kind === "plaza"
          ? 0xefe0bd
          : tile.kind === "sand"
            ? ISO_COLORS.sand
            : (tile.gx + tile.gy) % 2 === 0
              ? ISO_COLORS.grassTop
              : ISO_COLORS.grassTopAlt;
    isoBlock(
      g,
      p.x,
      p.y,
      color,
      elevation,
      ISO.tileThickness + (tile.gx === 0 || tile.gy === 0 || tile.gx === VILLAGE_GRID.cols - 1 || tile.gy === VILLAGE_GRID.rows - 1 ? 16 : 0),
      { left: ISO_COLORS.soil, right: ISO_COLORS.soilDark },
    );
    if (tile.kind === "path" || tile.kind === "plaza") {
      g.lineStyle(1, ISO_COLORS.pathEdge, 0.4);
      g.strokeEllipse(p.x, p.y - elevation, ISO.tileW * 0.5, ISO.tileH * 0.5);
    }
  }

  // River bank foam.
  for (const tile of tiles) {
    if (tile.kind !== "water") continue;
    const p = map.project(tile.gx, tile.gy);
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const) {
      const neighbor = map.tileAt(tile.gx + dx, tile.gy + dy);
      if (neighbor && neighbor.kind !== "water" && neighbor.kind !== "bridge") {
        g.lineStyle(2.4, ISO_COLORS.waterFoam, 0.5);
        g.beginPath();
        g.moveTo(p.x + dx * 24, p.y + dy * 12 - 2);
        g.lineTo(p.x + dx * 8, p.y + dy * 4 + 4);
        g.strokePath();
      }
    }
  }
}

/**
 * Draws the level props, registers collision footprints, and returns the
 * interactable hotspots with their screen positions.
 */
export function buildVillage(scene: Phaser.Scene, map: VillageMap): VillageBuild {
  const waterCells: Array<{ x: number; y: number; phase: number }> = [];
  for (const row of map.tiles) {
    for (const tile of row) {
      if (tile.kind === "water") {
        const p = map.project(tile.gx, tile.gy);
        waterCells.push({ x: p.x, y: p.y, phase: (tile.gx * 2.1 + tile.gy * 3.7) % (Math.PI * 2) });
      }
    }
  }

  const hotspots: Hotspot[] = [];
  const blockers: Array<{ gx: number; gy: number; rx: number; ry: number }> = [];

  const addProp = (
    gx: number,
    gy: number,
    draw: (g: Phaser.GameObjects.Graphics, x: number, y: number) => void,
    block?: { rx: number; ry?: number },
  ): Phaser.GameObjects.Graphics => {
    const p = map.groundAt(gx, gy);
    const g = scene.add.graphics();
    draw(g, p.x, p.y);
    g.setDepth(p.y);
    if (block) {
      blockers.push({ gx, gy, rx: block.rx, ry: block.ry ?? block.rx });
    }
    return g;
  };

  // ---- residential houses (right bank) ----------------------------------
  addProp(19.4, 12.6, (g, x, y) =>
    isoHouse(g, x, y, {
      wallW: 46,
      wallH: 36,
      roof: ISO_COLORS.roofTerracotta,
      roofSide: ISO_COLORS.roofTerracottaDark,
      windows: [
        { side: "left", offset: 4, y: 2 },
        { side: "right", offset: 4, y: 2, lit: true },
      ],
    }),
  { rx: 0.9 });
  addProp(22.4, 11.4, (g, x, y) =>
    isoTownHouse(g, x, y, { wall: ISO_COLORS.wallSand, roof: ISO_COLORS.roofBlue, roofSide: ISO_COLORS.roofBlueDark, floors: 2, awning: ISO_COLORS.roofTerracotta }),
  { rx: 0.9 });
  addProp(24.6, 12.4, (g, x, y) =>
    isoHouse(g, x, y, {
      wallW: 42,
      wallH: 32,
      roof: ISO_COLORS.roofTeal,
      roofSide: ISO_COLORS.roofTealDark,
      windows: [{ side: "left", offset: 6, y: 3, lit: true }],
    }),
  { rx: 0.85 });
  addProp(18.4, 19.8, (g, x, y) =>
    isoHouse(g, x, y, { wallW: 44, wallH: 34, roof: ISO_COLORS.roofBlue, roofSide: ISO_COLORS.roofBlueDark }),
  { rx: 0.9 });
  addProp(25.6, 19.4, (g, x, y) =>
    isoHouse(g, x, y, { wallW: 40, wallH: 30, roof: ISO_COLORS.roofTerracotta, roofSide: ISO_COLORS.roofTerracottaDark }),
  { rx: 0.85 });
  addProp(30.6, 12.6, (g, x, y) =>
    isoHouse(g, x, y, { wallW: 38, wallH: 30, roof: ISO_COLORS.roofGreen, roofSide: ISO_COLORS.roofGreenDark }),
  { rx: 0.8 });

  // ---- houses on the west bank ------------------------------------------
  addProp(6.4, 10.6, (g, x, y) =>
    isoHouse(g, x, y, { wallW: 40, wallH: 32, roof: ISO_COLORS.roofTeal, roofSide: ISO_COLORS.roofTealDark }),
  { rx: 0.85 });
  addProp(5.6, 18.0, (g, x, y) =>
    isoHouse(g, x, y, { wallW: 42, wallH: 34, roof: ISO_COLORS.roofTerracotta, roofSide: ISO_COLORS.roofTerracottaDark }),
  { rx: 0.85 });
  addProp(6.2, 23.4, (g, x, y) =>
    isoHouse(g, x, y, { wallW: 38, wallH: 30, roof: ISO_COLORS.roofBlue, roofSide: ISO_COLORS.roofBlueDark }),
  { rx: 0.8 });

  // ---- trees, reeds, rocks ----------------------------------------------
  const trees: Array<[number, number, number, "round" | "pine" | "palm" | "bush"]> = [
    [5.2, 8.2, 1.1, "round"],
    [8.4, 7.4, 0.95, "pine"],
    [4.4, 17.2, 1.05, "round"],
    [6.2, 23.4, 0.9, "pine"],
    [9.6, 6.2, 0.8, "bush"],
    [16.4, 9.4, 0.95, "palm"],
    [17.2, 22.6, 1.05, "round"],
    [27.8, 9.6, 0.9, "pine"],
    [30.4, 19.6, 1.1, "round"],
    [22.8, 22.4, 0.85, "bush"],
    [14.8, 6.2, 0.85, "round"],
    [15.8, 25.0, 0.9, "palm"],
    [30.4, 15.2, 0.95, "round"],
    [9.8, 14.6, 0.85, "bush"],
    [4.8, 13.6, 0.95, "round"],
    [29.4, 23.4, 0.9, "pine"],
  ];
  for (const [gx, gy, scale, variant] of trees) {
    addProp(gx, gy, (g, x, y) => isoTree(g, x, y, scale, variant), { rx: 0.34 });
  }
  for (const [gx, gy] of [
    [10.4, 9.4],
    [14.4, 17.2],
    [10.8, 22.4],
    [3.6, 12.8],
    [16.6, 4.8],
    [29.4, 12.2],
  ] as const) {
    addProp(gx, gy, (g, x, y) => isoRock(g, x, y, 0.75), { rx: 0.3 });
  }
  for (const [gx, gy, seed] of [
    [16.8, 15.4, 2],
    [17.6, 18.4, 5],
    [8.6, 13.4, 8],
    [24.2, 9.8, 12],
    [26.6, 21.6, 3],
    [20.6, 23.2, 7],
  ] as const) {
    addProp(gx, gy, (g, x, y) => isoFlowers(g, x, y, seed));
  }
  for (const [gx, gy, seed] of [
    [10.2, 11.2, 1],
    [14.2, 20.2, 4],
    [17.2, 7.6, 9],
    [28.2, 17.6, 6],
    [4.8, 20.6, 11],
    [23.4, 24.2, 13],
  ] as const) {
    addProp(gx, gy, (g, x, y) => isoGrassTufts(g, x, y, seed));
  }

  // ---- street furniture -------------------------------------------------
  for (const [gx, gy] of [
    [17.6, 16.6],
    [26.4, 16.4],
    [15.4, 16.4],
  ] as const) {
    addProp(gx, gy, (g, x, y) => isoStreetLamp(g, x, y, 0.9));
  }
  addProp(19.6, 16.6, (g, x, y) => isoBench(g, x, y, 1), { rx: 0.4 });
  addProp(24.6, 18.0, (g, x, y) => isoBench(g, x, y, 0.9), { rx: 0.4 });
  addProp(27.2, 16.8, (g, x, y) => isoBarrels(g, x, y, 1), { rx: 0.35 });
  addProp(20.6, 20.6, (g, x, y) => isoBarrels(g, x, y, 0.8), { rx: 0.3 });

  // ---- bridge ------------------------------------------------------------
  const bridgePoint = map.project(BRIDGE.gx, BRIDGE.gy);
  addProp(BRIDGE.gx, BRIDGE.gy, (g, x, y) => isoBridge(g, x, y - 4, 150, 58));
  void bridgePoint;

  // ---- drainage outlet ---------------------------------------------------
  const drainPoint = map.groundAt(13.4, 12.0);
  addProp(13.4, 12.0, (g, x, y) => {
    isoShadow(g, x, y, 16, 7, 0.2);
    isoCylinder(g, x, y, 10, 14, ISO_COLORS.waterTankDark, ISO_COLORS.waterTank, 5);
    g.fillStyle(ISO_COLORS.dirtyWater, 1);
    g.fillEllipse(x, y - 14, 16, 7);
    g.fillStyle(ISO_COLORS.trashDark, 0.55);
    g.fillEllipse(x + 14, y + 2, 16, 5);
    g.fillStyle(ISO_COLORS.trash, 0.8);
    g.fillCircle(x + 20, y + 4, 3);
    g.fillCircle(x + 26, y + 5, 2);
  });
  hotspots.push({
    id: "clue-drain",
    type: "clue",
    label: "Saluran air limbah",
    prompt: "Periksa saluran air limbah",
    x: drainPoint.x,
    y: drainPoint.y - 6,
    radius: 92,
    once: true,
  });

  // ---- pollution evidence ------------------------------------------------
  const wastePoint = map.groundAt(15.8, 17.8);
  addProp(15.8, 17.8, (g, x, y) => {
    isoWastePile(g, x, y, 1.05);
    g.fillStyle(ISO_COLORS.waterFoam, 0.35);
    g.fillEllipse(x + 18, y + 6, 26, 8);
  }, { rx: 0.41 });
  hotspots.push({
    id: "clue-waste",
    type: "clue",
    label: "Tumpukan sampah di tepi sungai",
    prompt: "Periksa tumpukan sampah",
    x: wastePoint.x,
    y: wastePoint.y - 6,
    radius: 90,
    once: true,
  });

  // ---- knowledge board ---------------------------------------------------
  const boardPoint = map.groundAt(23.4, 14.2);
  addProp(23.4, 14.2, (g, x, y) => isoInfoBoard(g, x, y, 1.15), { rx: 0.45 });
  hotspots.push({
    id: "knowledge-eco",
    type: "knowledge",
    label: "Papan pengetahuan ECO",
    prompt: "Baca papan pengetahuan",
    x: boardPoint.x,
    y: boardPoint.y - 10,
    radius: 92,
    once: true,
  });

  // ---- community area ----------------------------------------------------
  const communityPoint = map.groundAt(22.4, 18.8);
  addProp(22.4, 18.8, (g, x, y) => {
    isoShadow(g, x, y, 40, 15, 0.18);
    // Clean-up camp tent
    poly(g, [
      [x - 34, y - 6],
      [x, y - 52],
      [x + 34, y - 6],
    ], ISO_COLORS.leafMid);
    poly(g, [
      [x, y - 52],
      [x + 34, y - 6],
      [x + 12, y - 6],
    ], 0xf2f7e4);
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillRect(x - 20, y - 36, 2.4, 30);
    g.fillRect(x + 18, y - 36, 2.4, 30);
    // Banner
    g.fillStyle(ISO_COLORS.ecoDark, 1);
    g.fillRoundedRect(x - 26, y - 62, 52, 14, 4);
    g.fillStyle(ISO_COLORS.gold, 1);
    g.fillCircle(x - 18, y - 55, 3);
    g.fillStyle(ISO_COLORS.paper, 1);
    g.fillRect(x - 11, y - 58, 26, 3);
    g.fillRect(x - 11, y - 53, 18, 3);
    // Sacks
    for (const dx of [-8, 4, 14]) {
      g.fillStyle(ISO_COLORS.trash, 1);
      g.fillEllipse(x + dx, y - 4, 12, 9);
    }
  }, { rx: 0.85 });
  hotspots.push({
    id: "community-cleanup",
    type: "community",
    label: "Posko aksi warga",
    prompt: "Bicara dengan warga di posko",
    x: communityPoint.x,
    y: communityPoint.y - 12,
    radius: 96,
    once: false,
  });

  // ---- NPC Bu Sari -------------------------------------------------------
  const npcPoint = map.groundAt(20.2, 15.2);
  const npcGraphics = scene.add.graphics();
  npcGraphics.setPosition(npcPoint.x, npcPoint.y);
  npcGraphics.setDepth(npcPoint.y + 1);
  scene.add
    .text(npcPoint.x, npcPoint.y - 62, "Bu Sari", {
      fontFamily: "Nunito, sans-serif",
      fontSize: "12px",
      fontStyle: "bold",
      color: "#20302b",
      backgroundColor: "rgba(255,251,235,0.92)",
      padding: { x: 7, y: 3 },
    })
    .setOrigin(0.5)
    .setDepth(npcPoint.y + 2);
  hotspots.push({
    id: "npc-bu-sari",
    type: "npc",
    label: "Bu Sari (warga sungai)",
    prompt: "Bicara dengan Bu Sari",
    x: npcPoint.x,
    y: npcPoint.y - 8,
    radius: 92,
    once: false,
  });

  // ---- ECO companion -----------------------------------------------------
  const ecoPoint = map.groundAt(21.6, 16.6);
  const ecoGraphics = scene.add.graphics();
  ecoGraphics.setPosition(ecoPoint.x, ecoPoint.y);
  ecoGraphics.setDepth(ecoPoint.y + 1);
  hotspots.push({
    id: "eco-companion",
    type: "eco",
    label: "ECO, teman penjelajahmu",
    prompt: "Tanya ECO",
    x: ecoPoint.x,
    y: ecoPoint.y - 10,
    radius: 88,
    once: false,
  });

  // ---- collision footprints ---------------------------------------------
  for (const blocker of blockers) {
    for (let gy = Math.round(blocker.gy - blocker.ry); gy <= Math.round(blocker.gy + blocker.ry); gy += 1) {
      for (let gx = Math.round(blocker.gx - blocker.rx); gx <= Math.round(blocker.gx + blocker.rx); gx += 1) {
        map.blocked.add(keyOf(gx, gy));
      }
    }
  }

  // River edge outside the bridge stays blocked one extra tile to avoid
  // walking on the bank lip.
  for (const row of map.tiles) {
    for (const tile of row) {
      if (tile.kind === "water") {
        map.blocked.add(keyOf(tile.gx, tile.gy));
      }
    }
  }

  const spawn = map.groundAt(21.2, 17.6);
  const eco = { x: ecoPoint.x, y: ecoPoint.y };
  const npc = { x: npcPoint.x, y: npcPoint.y };

  const redrawNpc = (time: number): void => {
    const bob = Math.sin(time / 700) * 0.8;
    npcGraphics.clear();
    npcGraphics.y = npcPoint.y + bob * 0.4;
    isoCharacter(npcGraphics, 0, 0, {
      direction: "down",
      phase: time / 900,
      moving: false,
      scale: 1.05,
      shirt: 0xb4577a,
      shirtDark: 0x93405f,
      pants: 0x3c5a72,
      hair: 0x3a2a22,
      hat: null,
      backpack: null,
    });
  };
  const redrawEco = (time: number): void => {
    const bob = 2 + Math.sin(time / 620) * 2;
    ecoGraphics.clear();
    isoEco(ecoGraphics, 0, 0, 1, Math.sin(time / 2100) > 0.985, bob);
  };

  const update = (time: number): void => {
    redrawNpc(time);
    redrawEco(time);
  };
  update(0);

  return {
    map,
    hotspots,
    spawn,
    npc,
    eco,
    waterCells,
    update,
  };
}

/** Draws the contextual interaction prompt chip above a hotspot. */
export function drawHotspotPrompt(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  active: boolean,
): void {
  g.clear();
  isoLabelChip(g, x, y, width, 30, active ? 0xfff4cc : 0xfffffb, active ? 0xe5bc50 : 0x246747, 0.97);
}