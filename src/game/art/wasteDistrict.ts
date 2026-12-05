import type Phaser from "phaser";
import {
  ISO,
  ISO_COLORS,
  isoBarrels,
  isoBlock,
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
 * Distrik Sampah — Mission 06 playable level (`circular-city`), final chapter.
 *
 * A recycling / industrial campus: a production-chain conveyor, a recycling
 * sorting line, a material-recovery facility (MRF), industrial sheds, stacked
 * bales of material and a recycling worker. Objective hotspots match the mission
 * data exactly: `waste-chain`, `waste-recycling`, `waste-mrf`, `waste-worker`.
 */

export const WASTE_GRID = { cols: 36, rows: 32 } as const;

export const WASTE_ORIGIN = {
  x: (WASTE_GRID.rows * ISO.tileW) / 2 + 40,
  y: 150,
} as const;

export const WASTE_SIZE = levelSize(WASTE_GRID.cols, WASTE_GRID.rows);

/** Hotspot ids emitted by this district, in mission-objective order. */
export const WASTE_OBJECTIVE_IDS = ["waste-chain", "waste-recycling", "waste-mrf", "waste-worker"] as const;

export function buildWasteMap(): LevelMap {
  return createLevelMap({
    grid: WASTE_GRID,
    origin: WASTE_ORIGIN,
    classify: (gx, gy) => {
      const yard = Math.hypot(gx - 16, gy - 13) < 5.2;
      const mainRoad = Math.abs(gy - 19) < 0.9 && gx > 2 && gx < 32;
      const crossRoad = Math.abs(gx - 8) < 0.8 && gy > 3 && gy < 27;
      const eastRoad = Math.abs(gx - 26) < 0.8 && gy > 4 && gy < 26;
      const southLane = Math.abs(gy - 25) < 0.7 && gx > 4 && gx < 30;
      // Settling pond in the north-east corner.
      const pond = Math.hypot(gx - 29.5, gy - 6.5) < 2.6;
      // Processing apron in the south-west.
      const apron = Math.hypot(gx - 12, gy - 24) < 3.6;
      let kind = "grass";
      let height = 1;
      if (pond) {
        kind = "water";
        height = 0;
      } else if (apron) {
        kind = "field";
      } else if (yard) {
        kind = "plaza";
      } else if (mainRoad || crossRoad || eastRoad || southLane) {
        kind = "path";
      }
      return { kind, height };
    },
  });
}

export function paintWasteTerrain(g: Phaser.GameObjects.Graphics, map: LevelMap): void {
  paintLevel(g, map, {
    colorFor: (tile) => {
      if (tile.kind === "field") return (tile.gx + tile.gy) % 2 === 0 ? 0xc9ced3 : 0xbcc3ca;
      if (tile.kind === "plaza") return (tile.gx + tile.gy) % 2 === 0 ? 0xdcd8cf : 0xd0cbc0;
      if (tile.kind === "path") return (tile.gx + tile.gy) % 3 === 0 ? ISO_COLORS.path : ISO_COLORS.pathDark;
      return (tile.gx + tile.gy) % 2 === 0 ? ISO_COLORS.grassTop : ISO_COLORS.grassTopAlt;
    },
    edgedKinds: ["path", "plaza", "field"],
  });
}

export function buildWaste(scene: Phaser.Scene, map: LevelMap): LevelBuild {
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

  // ---- production chain conveyor (clue) ---------------------------------
  const beltStart = map.groundAt(20.0, 9.0);
  const beltEnd = map.groundAt(28.0, 13.0);
  const belt = scene.add.graphics().setDepth((beltStart.y + beltEnd.y) / 2);
  const beltSteps = 8;
  for (let i = 0; i <= beltSteps; i += 1) {
    const t = i / beltSteps;
    const px = beltStart.x + (beltEnd.x - beltStart.x) * t;
    const py = beltStart.y + (beltEnd.y - beltStart.y) * t;
    isoBlock(belt, px, py, 0xb9bfc4, 6, 10, { left: 0x8f959b, right: 0x7c8288 });
  }
  belt.lineStyle(6, 0x4a4f55, 0.9);
  belt.beginPath();
  belt.moveTo(beltStart.x, beltStart.y - 6);
  belt.lineTo(beltEnd.x, beltEnd.y - 6);
  belt.strokePath();
  for (let i = 1; i < beltSteps; i += 1) {
    const t = i / beltSteps;
    const px = beltStart.x + (beltEnd.x - beltStart.x) * t;
    const py = beltStart.y + (beltEnd.y - beltStart.y) * t - 6;
    belt.fillStyle(i % 2 === 0 ? ISO_COLORS.woodLight : ISO_COLORS.trash, 1);
    belt.fillRect(px - 5, py - 4, 10, 7);
  }
  addProp(20.0, 9.0, (g, x, y) => isoBarrels(g, x, y, 1.0), { rx: 0.3 });
  addProp(28.0, 13.0, (g, x, y) => isoWastePile(g, x, y, 1.05), { rx: 0.4 });
  const chainPoint = map.groundAt(23.8, 11.0);
  hotspots.push({
    id: "waste-chain",
    type: "clue",
    label: "Rantai produksi material",
    prompt: "Telusuri rantai produksi material",
    x: chainPoint.x,
    y: chainPoint.y - 12,
    radius: 96,
    once: true,
  });

  // ---- recycling sorting line (knowledge) -------------------------------
  addProp(13.5, 18.5, (g, x, y) => {
    isoShadow(g, x, y + 2, 40, 14, 0.16);
    const bins = [ISO_COLORS.binGreen, ISO_COLORS.binBlue, ISO_COLORS.binOrange];
    bins.forEach((color, i) => {
      const bx = x - 22 + i * 22;
      g.fillStyle(color, 1);
      g.fillRect(bx - 7, y - 16, 14, 16);
      g.fillStyle(0xffffff, 0.85);
      g.fillRect(bx - 7, y - 16, 14, 3);
      g.fillStyle(ISO_COLORS.ink, 0.4);
      g.fillRect(bx - 4, y - 11, 8, 2);
    });
    isoWastePile(g, x - 30, y + 8, 0.85);
    isoWastePile(g, x + 30, y + 8, 0.85);
    // Roofed sorting shed.
    isoHouse(g, x, y - 26, {
      wallW: 66,
      wallH: 20,
      roof: ISO_COLORS.roofTeal,
      roofSide: ISO_COLORS.roofTealDark,
      door: false,
    });
  }, { rx: 1.1, ry: 0.7 });
  const sortPoint = map.groundAt(13.5, 18.5);
  hotspots.push({
    id: "waste-recycling",
    type: "knowledge",
    label: "Lini daur ulang",
    prompt: "Pelajari lini daur ulang",
    x: sortPoint.x,
    y: sortPoint.y - 14,
    radius: 96,
    once: true,
  });

  // ---- silos beside the sorting line ------------------------------------
  addProp(10.5, 21.0, (g, x, y) => {
    isoCylinder(g, x, y, 14, 44, ISO_COLORS.waterTankDark, ISO_COLORS.waterTank);
    isoCylinder(g, x + 24, y + 6, 10, 32, ISO_COLORS.rockDark, ISO_COLORS.rock);
  }, { rx: 0.9 });

  // ---- material-recovery facility (clue) --------------------------------
  addProp(25.0, 22.0, (g, x, y) => {
    isoShadow(g, x + 6, y + 4, 46, 17, 0.2);
    isoTownHouse(g, x, y, {
      wall: ISO_COLORS.wallGrey,
      roof: ISO_COLORS.roofBlue,
      roofSide: ISO_COLORS.roofBlueDark,
      floors: 2,
    });
    isoHouse(g, x - 40, y + 6, {
      wallW: 50,
      wallH: 30,
      roof: ISO_COLORS.roofGreen,
      roofSide: ISO_COLORS.roofGreenDark,
      door: false,
    });
    isoCylinder(g, x + 34, y + 2, 11, 46, ISO_COLORS.woodDark, ISO_COLORS.woodLight);
    // Stacked bales of recovered material.
    isoWastePile(g, x - 22, y + 22, 1.0);
    isoWastePile(g, x + 4, y + 24, 1.0);
    isoWastePile(g, x + 30, y + 18, 0.9);
  }, { rx: 1.4, ry: 0.9 });
  const mrfPoint = map.groundAt(25.0, 22.0);
  hotspots.push({
    id: "waste-mrf",
    type: "clue",
    label: "Fasilitas pemulihan material",
    prompt: "Periksa fasilitas pemulihan material",
    x: mrfPoint.x,
    y: mrfPoint.y - 12,
    radius: 96,
    once: true,
  });

  // ---- green + street furniture -----------------------------------------
  for (const [gx, gy, scale, variant] of [
    [4.6, 6.0, 0.95, "round"],
    [12.0, 5.0, 0.85, "pine"],
    [29.0, 22.0, 0.95, "round"],
    [5.0, 22.5, 0.85, "bush"],
    [18.0, 27.0, 0.9, "round"],
  ] as const) {
    addProp(gx, gy, (g, x, y) => isoTree(g, x, y, scale, variant), { rx: 0.34 });
  }
  for (const [gx, gy] of [[7.0, 10.0], [22.0, 6.0], [17.5, 22.5]] as const) {
    addProp(gx, gy, (g, x, y) => isoRock(g, x, y, 0.7), { rx: 0.28 });
  }
  for (const [gx, gy, seed] of [[11.0, 15.0, 3], [20.5, 16.5, 8], [14.0, 10.0, 5]] as const) {
    addProp(gx, gy, (g, x, y) => isoFlowers(g, x, y, seed));
  }
  for (const [gx, gy, seed] of [[18.5, 12.5, 2], [9.0, 17.0, 7], [24.0, 8.0, 12]] as const) {
    addProp(gx, gy, (g, x, y) => isoGrassTufts(g, x, y, seed));
  }
  addProp(18.0, 19.5, (g, x, y) => isoBarrels(g, x, y, 0.95), { rx: 0.3 });
  addProp(23.0, 16.0, (g, x, y) => isoBarrels(g, x, y, 0.9), { rx: 0.3 });
  for (const [gx, gy] of [[8.0, 15.0], [26.0, 17.0], [15.0, 22.0]] as const) {
    addProp(gx, gy, (g, x, y) => isoStreetLamp(g, x, y, 0.95));
  }
  addProp(16.5, 11.5, (g, x, y) => isoInfoBoard(g, x, y, 1.05), { rx: 0.4 });

  // ---- recycling worker NPC (npc) ---------------------------------------
  const npcPoint = map.groundAt(14.5, 20.5);
  const npcGraphics = scene.add.graphics().setPosition(npcPoint.x, npcPoint.y).setDepth(npcPoint.y + 1);
  scene.add
    .text(npcPoint.x, npcPoint.y - 60, "Pekerja Daur Ulang", {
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
    id: "waste-worker",
    type: "npc",
    label: "Pekerja Daur Ulang",
    prompt: "Bicara dengan pekerja daur ulang",
    x: npcPoint.x,
    y: npcPoint.y - 8,
    radius: 94,
    once: false,
  });

  // ---- ECO companion -----------------------------------------------------
  const ecoPoint = map.groundAt(17.0, 16.0);
  const ecoGraphics = scene.add.graphics().setPosition(ecoPoint.x, ecoPoint.y).setDepth(ecoPoint.y + 1);

  // ---- water cells (settling pond shimmer) ------------------------------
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
      shirt: 0xd98a2b,
      shirtDark: 0xa8641a,
      pants: 0x3c5a72,
      hair: 0x2f2620,
      hat: 0xe5bc50,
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
    spawn: map.groundAt(16.0, 17.0),
    npc: { x: npcPoint.x, y: npcPoint.y },
    eco: { x: ecoPoint.x, y: ecoPoint.y },
    waterCells,
    update,
  };
}
