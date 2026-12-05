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
  isoRock,
  isoShadow,
  isoSolarPanels,
  isoStreetLamp,
  isoTree,
  isoWaterTanks,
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
import { nearestWalkableCell } from "@/game/systems/navigation/walkability";

/**
 * Distrik Energi — Mission 05 playable level (`power-the-future`).
 *
 * A solar field, an electrical substation with pylons and overhead lines, and a
 * residential row learning to save energy. Objective hotspots match the mission
 * data exactly: `energy-grid`, `energy-solar`, `energy-household`.
 *
 * Spawn note: the authored spawn tile sits at the crossroad/bench crossing
 * (16, 17). The bench prop blocks a tile that overlaps the player footprint
 * there, so the spawn is resolved through {@link nearestWalkableCell} with the
 * same clearance rule the scene uses. Without this, every quest route started
 * from a blocked cell and reported "unreachable".
 */

export const ENERGY_GRID = { cols: 33, rows: 29 } as const;

export const ENERGY_ORIGIN = {
  x: (ENERGY_GRID.rows * ISO.tileW) / 2 + 40,
  y: 150,
} as const;

export const ENERGY_SIZE = levelSize(ENERGY_GRID.cols, ENERGY_GRID.rows);

/** Hotspot ids emitted by this district, in mission-objective order. */
export const ENERGY_OBJECTIVE_IDS = ["energy-grid", "energy-solar", "energy-household"] as const;

export function buildEnergyMap(): LevelMap {
  return createLevelMap({
    grid: ENERGY_GRID,
    origin: ENERGY_ORIGIN,
    classify: (gx, gy) => {
      const solarField = Math.hypot(gx - 22, gy - 7.5) < 4.4;
      const substation = Math.hypot(gx - 8, gy - 20) < 3.2;
      const mainRoad = Math.abs(gy - 14) < 0.85 && gx > 2 && gx < 30;
      const crossRoad = Math.abs(gx - 16) < 0.8 && gy > 3 && gy < 25;
      const southLane = Math.abs(gy - 20.5) < 0.6 && gx > 4 && gx < 27;
      // Cooling pond beside the substation.
      const pond = Math.hypot(gx - 26.5, gy - 20.5) < 2.3;
      let kind = "grass";
      let height = 1;
      if (pond) {
        kind = "water";
        height = 0;
      } else if (solarField) {
        kind = "field";
      } else if (substation) {
        kind = "plaza";
      } else if (mainRoad || crossRoad || southLane) {
        kind = "path";
      }
      return { kind, height };
    },
  });
}

export function paintEnergyTerrain(g: Phaser.GameObjects.Graphics, map: LevelMap): void {
  paintLevel(g, map, {
    colorFor: (tile) => {
      if (tile.kind === "field") return (tile.gx + tile.gy) % 2 === 0 ? 0xd3dbe7 : 0xc4cfdd;
      if (tile.kind === "plaza") return (tile.gx + tile.gy) % 2 === 0 ? 0xe9e4d8 : 0xded7c7;
      if (tile.kind === "path") return (tile.gx + tile.gy) % 3 === 0 ? ISO_COLORS.path : ISO_COLORS.pathDark;
      return (tile.gx + tile.gy) % 2 === 0 ? ISO_COLORS.grassTop : ISO_COLORS.grassTopAlt;
    },
    edgedKinds: ["path", "plaza", "field"],
  });
}

export function buildEnergy(scene: Phaser.Scene, map: LevelMap): LevelBuild {
  const hotspots: LevelHotspot[] = [];

  const addProp = (
    gx: number,
    gy: number,
    draw: (g: Phaser.GameObjects.Graphics, x: number, y: number) => void,
    block?: { rx: number; ry?: number },
  ): Phaser.GameObjects.Graphics => {
    const p = map.groundAt(gx, gy);
    const g = scene.add.graphics().setDepth(p.y);
    draw(g, p.x, p.y);
    if (block) blockArea(map, gx, gy, block.rx, block.ry ?? block.rx);
    return g;
  };

  // ---- solar field (knowledge) ------------------------------------------
  const solarSpots: Array<[number, number, number, number]> = [
    [20.2, 5.6, 3, 2],
    [23.8, 5.6, 3, 2],
    [20.2, 9.0, 3, 2],
    [23.8, 9.0, 3, 2],
  ];
  for (const [gx, gy, cols, rows] of solarSpots) {
    addProp(gx, gy, (g, x, y) => isoSolarPanels(g, x, y, cols, rows, 1.05), { rx: 1.2, ry: 0.8 });
  }
  const solarHotspot = map.groundAt(22.0, 7.6);

  // ---- electrical substation (clue) -------------------------------------
  const substation = map.groundAt(8.0, 20.0);
  addProp(8.0, 20.0, (g, x, y) => {
    isoShadow(g, x, y + 2, 42, 15, 0.2);
    // Fenced transformer yard with two cabinets.
    g.fillStyle(ISO_COLORS.woodDark, 1);
    for (const dx of [-34, 34]) g.fillRect(x + dx - 1.5, y - 30, 3, 30);
    g.fillStyle(ISO_COLORS.wallGrey, 1);
    g.fillRect(x - 24, y - 30, 20, 26);
    g.fillRect(x + 6, y - 24, 16, 20);
    g.fillStyle(ISO_COLORS.solar, 1);
    g.fillRect(x - 20, y - 26, 12, 6);
    g.fillStyle(ISO_COLORS.danger, 1);
    g.fillCircle(x + 14, y - 12, 3);
    // Warning sign
    g.fillStyle(ISO_COLORS.gold, 1);
    g.fillRect(x - 6, y - 40, 12, 10);
    g.fillStyle(ISO_COLORS.ink, 1);
    g.fillRect(x - 1, y - 38, 2, 4);
    g.fillRect(x - 1, y - 33, 2, 2);
  }, { rx: 1.0, ry: 0.8 });
  hotspots.push({
    id: "energy-grid",
    type: "clue",
    label: "Jaringan listrik",
    prompt: "Periksa jaringan listrik",
    x: substation.x,
    y: substation.y - 12,
    radius: 96,
    once: true,
  });
  hotspots.push({
    id: "energy-solar",
    type: "knowledge",
    label: "Panel energi terbarukan",
    prompt: "Pelajari panel surya",
    x: solarHotspot.x,
    y: solarHotspot.y - 12,
    radius: 98,
    once: true,
  });

  // ---- pylons + overhead lines ------------------------------------------
  const pylonGxs = [7, 12, 17, 22, 27];
  const lineY = 12.4;
  for (const gx of pylonGxs) {
    const p = map.groundAt(gx, lineY);
    const g = scene.add.graphics().setDepth(p.y);
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillRect(p.x - 3, p.y - 74, 6, 74);
    g.fillStyle(ISO_COLORS.woodLight, 1);
    g.fillRect(p.x - 18, p.y - 68, 36, 4);
    g.fillStyle(ISO_COLORS.gold, 1);
    g.fillCircle(p.x, p.y - 64, 3.5);
  }
  const wire = scene.add.graphics().setDepth(map.groundAt(17, lineY).y - 2);
  wire.lineStyle(1.6, ISO_COLORS.ink, 0.45);
  for (let i = 0; i < pylonGxs.length - 1; i += 1) {
    const a = map.groundAt(pylonGxs[i], lineY);
    const b = map.groundAt(pylonGxs[i + 1], lineY);
    wire.beginPath();
    wire.moveTo(a.x, a.y - 64);
    wire.lineTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 54);
    wire.lineTo(b.x, b.y - 64);
    wire.strokePath();
  }

  // ---- water tanks + cooling pond ---------------------------------------
  addProp(6.0, 17.0, (g, x, y) => isoWaterTanks(g, x, y, 1.05), { rx: 0.9 });
  const pondPoint = map.groundAt(26.5, 20.5);
  addProp(26.5, 20.5, (g, x, y) => {
    isoShadow(g, x, y, 26, 10, 0.12);
    g.lineStyle(2, ISO_COLORS.waterFoam, 0.4);
    g.strokeEllipse(x, y, 46, 18);
  });

  // ---- residential row ---------------------------------------------------
  addProp(4.6, 9.4, (g, x, y) => isoHouse(g, x, y, { wallW: 40, wallH: 32, roof: ISO_COLORS.roofBlue, roofSide: ISO_COLORS.roofBlueDark, windows: [{ side: "left", offset: 5, y: 3, lit: true }] }), { rx: 0.8 });
  addProp(9.8, 8.4, (g, x, y) => isoHouse(g, x, y, { wallW: 38, wallH: 30, roof: ISO_COLORS.roofTeal, roofSide: ISO_COLORS.roofTealDark }), { rx: 0.8 });
  addProp(27.0, 13.0, (g, x, y) => isoHouse(g, x, y, { wallW: 40, wallH: 30, roof: ISO_COLORS.roofTerracotta, roofSide: ISO_COLORS.roofTerracottaDark }), { rx: 0.8 });
  addProp(27.4, 16.6, (g, x, y) => isoHouse(g, x, y, { wallW: 36, wallH: 28, roof: ISO_COLORS.roofGreen, roofSide: ISO_COLORS.roofGreenDark }), { rx: 0.75 });

  // ---- green + furniture -------------------------------------------------
  for (const [gx, gy, scale, variant] of [
    [5.6, 13.4, 0.9, "round"],
    [12.8, 6.6, 0.85, "pine"],
    [26.0, 9.4, 0.9, "round"],
    [13.4, 22.8, 0.85, "bush"],
    [20.0, 21.6, 0.95, "round"],
  ] as const) {
    addProp(gx, gy, (g, x, y) => isoTree(g, x, y, scale, variant), { rx: 0.34 });
  }
  for (const [gx, gy] of [[6.0, 22.4], [18.4, 11.0], [24.6, 23.0]] as const) {
    addProp(gx, gy, (g, x, y) => isoRock(g, x, y, 0.7), { rx: 0.28 });
  }
  for (const [gx, gy, seed] of [[14.2, 17.6, 2], [24.8, 12.0, 8], [10.6, 24.2, 5]] as const) {
    addProp(gx, gy, (g, x, y) => isoFlowers(g, x, y, seed));
  }
  for (const [gx, gy, seed] of [[18.6, 14.4, 3], [7.8, 11.4, 7], [22.6, 16.0, 12]] as const) {
    addProp(gx, gy, (g, x, y) => isoGrassTufts(g, x, y, seed));
  }
  addProp(13.0, 14.4, (g, x, y) => isoBench(g, x, y, 1), { rx: 0.4 });
  addProp(18.2, 15.0, (g, x, y) => isoBarrels(g, x, y, 0.85), { rx: 0.3 });
  for (const [gx, gy] of [[11.6, 13.6], [20.4, 13.6], [9.6, 19.0]] as const) {
    addProp(gx, gy, (g, x, y) => isoStreetLamp(g, x, y, 0.9));
  }
  addProp(16.6, 16.2, (g, x, y) => isoInfoBoard(g, x, y, 1.05), { rx: 0.4 });

  // ---- household NPC (npc) ----------------------------------------------
  const npcPoint = map.groundAt(13.0, 17.4);
  const npcGraphics = scene.add.graphics().setPosition(npcPoint.x, npcPoint.y).setDepth(npcPoint.y + 1);
  scene.add
    .text(npcPoint.x, npcPoint.y - 60, "Bu Ratna", {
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
    id: "energy-household",
    type: "npc",
    label: "Bu Ratna (warga Distrik Energi)",
    prompt: "Bicara tentang hemat energi",
    x: npcPoint.x,
    y: npcPoint.y - 8,
    radius: 94,
    once: false,
  });

  // ---- ECO companion -----------------------------------------------------
  const ecoPoint = map.groundAt(15.6, 15.4);
  const ecoGraphics = scene.add.graphics().setPosition(ecoPoint.x, ecoPoint.y).setDepth(ecoPoint.y + 1);

  // ---- water cells (cooling pond shimmer) -------------------------------
  const waterCells: Array<{ x: number; y: number; phase: number }> = [];
  for (const row of map.tiles) {
    for (const tile of row) {
      if (tile.kind !== "water") continue;
      const p = map.project(tile.gx, tile.gy);
      waterCells.push({ x: p.x, y: p.y, phase: (tile.gx * 2.1 + tile.gy * 3.7) % (Math.PI * 2) });
    }
  }
  void pondPoint;

  const redrawNpc = (time: number): void => {
    const bob = Math.sin(time / 700) * 0.8;
    npcGraphics.clear();
    npcGraphics.y = npcPoint.y + bob * 0.4;
    isoCharacter(npcGraphics, 0, 0, {
      direction: "down",
      phase: time / 900,
      moving: false,
      scale: 1.05,
      shirt: 0x55865b,
      shirtDark: 0x3d6843,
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

  // Authored spawn (16, 17.4) overlaps the bench footprint; resolve it to the
  // nearest cell that is genuinely free so quest guidance has a walkable start.
  const safeSpawnCell = nearestWalkableCell(map, 16.0, 17.4, 8, 2);

  return {
    map,
    hotspots,
    spawn: safeSpawnCell ? map.groundAt(safeSpawnCell.x, safeSpawnCell.y) : map.groundAt(16.0, 17.4),
    npc: { x: npcPoint.x, y: npcPoint.y },
    eco: { x: ecoPoint.x, y: ecoPoint.y },
    waterCells,
    update,
  };
}