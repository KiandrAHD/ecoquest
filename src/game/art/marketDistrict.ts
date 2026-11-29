import type Phaser from "phaser";
import {
  ISO,
  ISO_COLORS,
  isoBarrels,
  isoBench,
  isoCharacter,
  isoEco,
  isoFlowers,
  isoGrassTufts,
  isoHouse,
  isoInfoBoard,
  isoMarketStall,
  isoRock,
  isoShadow,
  isoStreetLamp,
  isoTownHouse,
  isoTree,
  isoWastePile,
} from "@/game/art/iso";
import {
  blockArea,
  createLevelMap,
  levelSize,
  paintLevel,
  type LevelBuild,
  type LevelHotspot,
  type LevelMap,
} from "@/game/art/districtLayout";

/**
 * Distrik Pasar — Mission 02 playable level (`zero-waste-neighborhood`).
 *
 * A dense market plaza ringed by stalls, a sorting station, organic-waste
 * compost and a drainage canal. Objective hotspots match the mission data
 * exactly: `market-sorting`, `market-organic`, `market-vendor`.
 */

export const MARKET_GRID = { cols: 30, rows: 26 } as const;

export const MARKET_ORIGIN = {
  x: (MARKET_GRID.rows * ISO.tileW) / 2 + 40,
  y: 150,
} as const;

export const MARKET_SIZE = levelSize(MARKET_GRID.cols, MARKET_GRID.rows);

/** Hotspot ids emitted by this district, in mission-objective order. */
export const MARKET_OBJECTIVE_IDS = ["market-sorting", "market-organic", "market-vendor"] as const;

export function buildMarketMap(): LevelMap {
  return createLevelMap({
    grid: MARKET_GRID,
    origin: MARKET_ORIGIN,
    classify: (gx, gy) => {
      const plaza = Math.hypot(gx - 15, gy - 12.5) < 4.2;
      const mainStreet = Math.abs(gy - 13) < 0.85 && gx > 2 && gx < 28;
      const crossStreet = Math.abs(gx - 15) < 0.8 && gy > 3 && gy < 23;
      const westLane = Math.abs(gx - 8) < 0.6 && gy > 5 && gy < 21;
      const eastLane = Math.abs(gx - 22) < 0.6 && gy > 5 && gy < 21;
      const backLane = Math.abs(gy - 20.5) < 0.6 && gx > 4 && gx < 26;
      // Drainage canal along the western edge.
      const canal = Math.abs(gx - 4.2) < 0.6 && gy > 6 && gy < 21;
      let kind = "grass";
      let height = 1;
      if (canal) {
        kind = "water";
        height = 0;
      } else if (plaza) {
        kind = "plaza";
      } else if (mainStreet || crossStreet || westLane || eastLane || backLane) {
        kind = "path";
      }
      return { kind, height };
    },
  });
}

export function paintMarketTerrain(g: Phaser.GameObjects.Graphics, map: LevelMap): void {
  paintLevel(g, map, {
    colorFor: (tile) => {
      if (tile.kind === "plaza") return (tile.gx + tile.gy) % 2 === 0 ? 0xf3e2bd : 0xecd6ab;
      if (tile.kind === "path") return (tile.gx + tile.gy) % 3 === 0 ? ISO_COLORS.path : ISO_COLORS.pathDark;
      return (tile.gx + tile.gy) % 2 === 0 ? ISO_COLORS.grassTop : ISO_COLORS.grassTopAlt;
    },
  });
}

export function buildMarket(scene: Phaser.Scene, map: LevelMap): LevelBuild {
  const hotspots: LevelHotspot[] = [];

  let obstacleSequence = 0;
  const addProp = (
    gx: number,
    gy: number,
    draw: (g: Phaser.GameObjects.Graphics, x: number, y: number) => void,
    block?: { rx: number; ry?: number },
  ): Phaser.GameObjects.Graphics => {
    const p = map.groundAt(gx, gy);
    const g = scene.add.graphics().setDepth(p.y);
    g.setName(`market-obstacle-${++obstacleSequence}`);
    g.setData("gridPosition", { x: gx, y: gy });
    draw(g, p.x, p.y);
    if (block) blockArea(map, gx, gy, block.rx, block.ry ?? block.rx);
    return g;
  };

  // ---- market stalls around the plaza ------------------------------------
  const stalls: Array<[number, number, number, number]> = [
    [10.8, 10.4, ISO_COLORS.kioskRed, 1.0],
    [14.6, 9.6, ISO_COLORS.kioskOrange, 1.05],
    [18.6, 10.4, ISO_COLORS.kioskRed, 1.0],
    [11.4, 15.4, ISO_COLORS.kioskOrange, 0.95],
    [18.8, 15.4, ISO_COLORS.kioskRed, 0.95],
  ];
  for (const [gx, gy, canopy, scale] of stalls) {
    addProp(gx, gy, (g, x, y) => isoMarketStall(g, x, y, { canopy, canopyAlt: ISO_COLORS.cream, scale }), { rx: 0.7 });
  }

  // ---- surrounding houses ------------------------------------------------
  addProp(5.6, 7.4, (g, x, y) => isoHouse(g, x, y, { wallW: 42, wallH: 32, roof: ISO_COLORS.roofTerracotta, roofSide: ISO_COLORS.roofTerracottaDark }), { rx: 0.8 });
  addProp(24.6, 6.8, (g, x, y) => isoTownHouse(g, x, y, { wall: ISO_COLORS.wallSand, roof: ISO_COLORS.roofBlue, roofSide: ISO_COLORS.roofBlueDark, floors: 2 }), { rx: 0.85 });
  addProp(25.6, 16.6, (g, x, y) => isoHouse(g, x, y, { wallW: 40, wallH: 30, roof: ISO_COLORS.roofTeal, roofSide: ISO_COLORS.roofTealDark }), { rx: 0.8 });
  addProp(7.4, 23.0, (g, x, y) => isoHouse(g, x, y, { wallW: 38, wallH: 30, roof: ISO_COLORS.roofGreen, roofSide: ISO_COLORS.roofGreenDark }), { rx: 0.8 });

  // ---- green + street furniture -----------------------------------------
  for (const [gx, gy, scale, variant] of [
    [5.2, 12.2, 1.0, "round"],
    [8.6, 6.2, 0.85, "bush"],
    [24.4, 11.0, 0.9, "pine"],
    [7.2, 18.4, 0.95, "round"],
    [26.2, 21.4, 1.0, "round"],
    [11.0, 22.6, 0.85, "bush"],
  ] as const) {
    addProp(gx, gy, (g, x, y) => isoTree(g, x, y, scale, variant), { rx: 0.34 });
  }
  for (const [gx, gy] of [[9.4, 12.4], [21.2, 18.0], [6.4, 15.2]] as const) {
    addProp(gx, gy, (g, x, y) => isoRock(g, x, y, 0.7), { rx: 0.28 });
  }
  for (const [gx, gy, seed] of [[13.2, 11.2, 3], [20.4, 13.6, 6], [9.2, 19.6, 9]] as const) {
    addProp(gx, gy, (g, x, y) => isoFlowers(g, x, y, seed));
  }
  for (const [gx, gy, seed] of [[16.8, 17.2, 2], [11.8, 13.4, 7], [23.2, 14.6, 11]] as const) {
    addProp(gx, gy, (g, x, y) => isoGrassTufts(g, x, y, seed));
  }
  addProp(19.6, 13.4, (g, x, y) => isoBench(g, x, y, 1), { rx: 0.4 });
  addProp(12.8, 16.8, (g, x, y) => isoBarrels(g, x, y, 0.9), { rx: 0.3 });
  for (const [gx, gy] of [[17.2, 14.2], [13.0, 8.6], [22.8, 17.4]] as const) {
    addProp(gx, gy, (g, x, y) => isoStreetLamp(g, x, y, 0.9));
  }

  // ---- sorting station (clue 1) -----------------------------------------
  const sorting = map.groundAt(12.4, 18.2);
  addProp(12.4, 18.2, (g, x, y) => {
    isoShadow(g, x, y + 1, 30, 11, 0.18);
    const bins = [ISO_COLORS.binGreen, ISO_COLORS.binBlue, ISO_COLORS.binOrange];
    bins.forEach((color, i) => {
      const bx = x - 20 + i * 20;
      g.fillStyle(color, 1);
      g.fillRect(bx - 7, y - 19, 14, 19);
      g.fillStyle(0xffffff, 0.85);
      g.fillRect(bx - 7, y - 19, 14, 3);
      g.fillStyle(ISO_COLORS.ink, 0.4);
      g.fillRect(bx - 4, y - 13, 8, 2);
    });
  }, { rx: 0.8 });
  hotspots.push({
    id: "market-sorting",
    type: "clue",
    label: "Tempat pemilahan sampah",
    prompt: "Amati tempat pemilahan sampah",
    x: sorting.x,
    y: sorting.y - 10,
    radius: 94,
    once: true,
  });

  // ---- organic compost (knowledge) --------------------------------------
  const organic = map.groundAt(17.8, 18.0);
  addProp(17.8, 18.0, (g, x, y) => {
    isoWastePile(g, x, y, 1.2);
    g.fillStyle(ISO_COLORS.leafMid, 0.8);
    g.fillEllipse(x - 4, y - 8, 18, 8);
    // Compost sign
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillRect(x + 18, y - 34, 3, 34);
    g.fillStyle(ISO_COLORS.cream, 1);
    g.fillRect(x + 10, y - 44, 22, 14);
    g.fillStyle(ISO_COLORS.leafDark, 1);
    g.fillCircle(x + 16, y - 37, 3);
  }, { rx: 0.7 });
  hotspots.push({
    id: "market-organic",
    type: "knowledge",
    label: "Sampah organik pasar",
    prompt: "Pelajari sampah organik pasar",
    x: organic.x,
    y: organic.y - 14,
    radius: 94,
    once: true,
  });

  // ---- knowledge board ---------------------------------------------------
  addProp(20.4, 14.4, (g, x, y) => isoInfoBoard(g, x, y, 1.05), { rx: 0.4 });

  // ---- vendor NPC (npc) --------------------------------------------------
  const npcPoint = map.groundAt(18.6, 12.6);
  const npcGraphics = scene.add.graphics().setPosition(npcPoint.x, npcPoint.y).setDepth(npcPoint.y + 1);
  scene.add
    .text(npcPoint.x, npcPoint.y - 60, "Pak Budi", {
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
    id: "market-vendor",
    type: "npc",
    label: "Pak Budi (pedagang pasar)",
    prompt: "Bicara dengan pedagang",
    x: npcPoint.x,
    y: npcPoint.y - 8,
    radius: 92,
    once: false,
  });

  // ---- ECO companion -----------------------------------------------------
  const ecoPoint = map.groundAt(15.4, 11.6);
  const ecoGraphics = scene.add.graphics().setPosition(ecoPoint.x, ecoPoint.y).setDepth(ecoPoint.y + 1);

  // ---- water cells (canal shimmer) --------------------------------------
  const waterCells: Array<{ x: number; y: number; phase: number }> = [];
  for (const row of map.tiles) {
    for (const tile of row) {
      if (tile.kind !== "water") continue;
      const p = map.project(tile.gx, tile.gy);
      waterCells.push({ x: p.x, y: p.y, phase: (tile.gx * 2.1 + tile.gy * 3.7) % (Math.PI * 2) });
    }
  }

  const redrawNpc = (time: number): void => {
    const bob = Math.sin(time / 700) * 0.8;
    npcGraphics.clear();
    npcGraphics.y = npcPoint.y + bob * 0.4;
    isoCharacter(npcGraphics, 0, 0, {
      direction: "down",
      phase: time / 900,
      moving: false,
      scale: 1.05,
      shirt: 0xc87838,
      shirtDark: 0x975125,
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
    spawn: map.groundAt(15.2, 16.6),
    npc: { x: npcPoint.x, y: npcPoint.y },
    eco: { x: ecoPoint.x, y: ecoPoint.y },
    waterCells,
    update,
  };
}