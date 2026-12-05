import type Phaser from "phaser";
import {
  ISO,
  ISO_COLORS,
  isoBench,
  isoCharacter,
  isoEco,
  isoFlowers,
  isoGrassTufts,
  isoInfoBoard,
  isoRock,
  isoSchool,
  isoShadow,
  isoStreetLamp,
  isoTownHouse,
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

/**
 * Distrik Edukasi — Mission 03 playable level (`clean-water-lessons`).
 *
 * A school campus: a classroom block with a clock gable, a water monitoring
 * lab, a small pond, garden beds and a playground. Objective hotspots match
 * the mission data exactly: `education-classroom`, `education-lab`,
 * `education-teacher`.
 */

export const EDUCATION_GRID = { cols: 32, rows: 28 } as const;

export const EDUCATION_ORIGIN = {
  x: (EDUCATION_GRID.rows * ISO.tileW) / 2 + 40,
  y: 150,
} as const;

export const EDUCATION_SIZE = levelSize(EDUCATION_GRID.cols, EDUCATION_GRID.rows);

/** Hotspot ids emitted by this district, in mission-objective order. */
export const EDUCATION_OBJECTIVE_IDS = ["education-classroom", "education-lab", "education-teacher"] as const;

export function buildEducationMap(): LevelMap {
  return createLevelMap({
    grid: EDUCATION_GRID,
    origin: EDUCATION_ORIGIN,
    classify: (gx, gy) => {
      // Small pond on the southwestern corner of the campus.
      const pond = Math.hypot(gx - 6.0, gy - 22.0) < 2.5;
      const campusPlaza = Math.abs(gx - 16) < 4.6 && Math.abs(gy - 14) < 3.6;
      const playground = Math.hypot(gx - 8.0, gy - 8.0) < 3.4;
      const mainWalk = Math.abs(gy - 14) < 0.85 && gx > 2 && gx < 30;
      const crossWalk = Math.abs(gx - 16) < 0.8 && gy > 3 && gy < 25;
      const labWalk = Math.abs(gx - 9.5) < 0.6 && gy > 5 && gy < 14;
      const gardenField = Math.hypot(gx - 24.5, gy - 21.0) < 3.3;
      let kind = "grass";
      let height = 1;
      if (pond) {
        kind = "water";
        height = 0;
      } else if (campusPlaza || playground) {
        kind = "plaza";
      } else if (mainWalk || crossWalk || labWalk) {
        kind = "path";
      } else if (gardenField) {
        kind = "field";
      }
      return { kind, height };
    },
  });
}

export function paintEducationTerrain(g: Phaser.GameObjects.Graphics, map: LevelMap): void {
  paintLevel(g, map, {
    colorFor: (tile) => {
      if (tile.kind === "field") return (tile.gx + tile.gy) % 2 === 0 ? 0x9cc96e : 0x92c164;
      if (tile.kind === "plaza") return (tile.gx + tile.gy) % 2 === 0 ? 0xf0e7d2 : 0xe7ddc4;
      if (tile.kind === "path") return (tile.gx + tile.gy) % 3 === 0 ? ISO_COLORS.path : ISO_COLORS.pathDark;
      return (tile.gx + tile.gy) % 2 === 0 ? ISO_COLORS.grassTop : ISO_COLORS.grassTopAlt;
    },
    edgedKinds: ["path", "plaza", "field"],
  });
}

export function buildEducation(scene: Phaser.Scene, map: LevelMap): LevelBuild {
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
    g.setName(`education-obstacle-${++obstacleSequence}`);
    g.setData("gridPosition", { x: gx, y: gy });
    draw(g, p.x, p.y);
    if (block) blockArea(map, gx, gy, block.rx, block.ry ?? block.rx);
    return g;
  };

  // ---- classroom block (clue) --------------------------------------------
  addProp(23.2, 9.2, (g, x, y) => isoSchool(g, x, y, 1.15), { rx: 1.6, ry: 1.1 });
  const classroom = map.groundAt(21.4, 11.0);
  hotspots.push({
    id: "education-classroom",
    type: "clue",
    label: "Kelas hijau",
    prompt: "Amati kelas hijau sekolah",
    x: classroom.x,
    y: classroom.y - 12,
    radius: 96,
    once: true,
  });

  // ---- water monitoring lab (knowledge) ----------------------------------
  addProp(9.6, 8.2, (g, x, y) => isoTownHouse(g, x, y, { wall: ISO_COLORS.wallMint, roof: ISO_COLORS.roofTeal, roofSide: ISO_COLORS.roofTealDark, floors: 2 }), { rx: 0.9 });
  addProp(7.2, 7.0, (g, x, y) => isoWaterTanks(g, x, y, 1.0), { rx: 0.8 });
  const lab = map.groundAt(10.8, 10.0);
  hotspots.push({
    id: "education-lab",
    type: "knowledge",
    label: "Laboratorium air",
    prompt: "Pelajari pemantauan kualitas air",
    x: lab.x,
    y: lab.y - 12,
    radius: 94,
    once: true,
  });

  // ---- campus pond --------------------------------------------------------
  addProp(6.0, 22.0, (g, x, y) => {
    isoShadow(g, x, y, 26, 10, 0.12);
    g.lineStyle(2, ISO_COLORS.waterFoam, 0.4);
    g.strokeEllipse(x, y, 48, 20);
  });

  // ---- garden beds ---------------------------------------------------------
  addProp(24.5, 20.6, (g, x, y) => {
    isoShadow(g, x, y + 2, 42, 14, 0.16);
    for (const row of [-1, 1]) {
      const by = y + row * 11;
      g.fillStyle(ISO_COLORS.woodDark, 1);
      g.fillRect(x - 26, by - 8, 52, 12);
      g.fillStyle(ISO_COLORS.soilDark, 1);
      g.fillRect(x - 23, by - 5, 46, 6);
      g.fillStyle(ISO_COLORS.leafMid, 1);
      for (let i = 0; i < 6; i += 1) g.fillCircle(x - 18 + i * 7.5, by - 6, 2.2);
    }
  }, { rx: 1.2, ry: 0.8 });

  // ---- playground ----------------------------------------------------------
  addProp(6.0, 9.8, (g, x, y) => isoBench(g, x, y, 1), { rx: 0.4 });
  addProp(9.6, 7.0, (g, x, y) => isoRock(g, x, y, 0.8), { rx: 0.28 });
  for (const [gx, gy, seed] of [[7.4, 6.4, 4], [10.0, 9.2, 5]] as const) {
    addProp(gx, gy, (g, x, y) => isoFlowers(g, x, y, seed));
  }

  // ---- green + street furniture -------------------------------------------
  for (const [gx, gy, scale, variant] of [
    [4.8, 14.8, 1.0, "round"],
    [13.0, 5.0, 0.9, "pine"],
    [28.6, 8.2, 0.95, "round"],
    [29.4, 17.6, 0.9, "pine"],
    [12.4, 22.8, 0.85, "bush"],
    [18.4, 24.2, 0.9, "round"],
    [27.0, 25.0, 0.8, "bush"],
  ] as const) {
    addProp(gx, gy, (g, x, y) => isoTree(g, x, y, scale, variant), { rx: 0.34 });
  }
  addProp(4.6, 23.4, (g, x, y) => isoRock(g, x, y, 0.7), { rx: 0.28 });
  for (const [gx, gy, seed] of [[14.6, 17.6, 3], [19.2, 12.6, 8], [8.4, 18.6, 11]] as const) {
    addProp(gx, gy, (g, x, y) => isoFlowers(g, x, y, seed));
  }
  for (const [gx, gy, seed] of [[16.2, 18.6, 2], [21.0, 20.4, 6], [5.4, 18.0, 9]] as const) {
    addProp(gx, gy, (g, x, y) => isoGrassTufts(g, x, y, seed));
  }
  addProp(13.8, 12.2, (g, x, y) => isoBench(g, x, y, 1), { rx: 0.4 });
  addProp(18.2, 16.4, (g, x, y) => isoBench(g, x, y, 0.9), { rx: 0.4 });
  for (const [gx, gy] of [[12.4, 15.4], [20.0, 13.0], [8.0, 12.0]] as const) {
    addProp(gx, gy, (g, x, y) => isoStreetLamp(g, x, y, 0.9));
  }
  addProp(18.6, 11.6, (g, x, y) => isoInfoBoard(g, x, y, 1.05), { rx: 0.4 });

  // ---- teacher NPC (npc) ---------------------------------------------------
  const npcPoint = map.groundAt(19.8, 12.2);
  const npcGraphics = scene.add.graphics().setPosition(npcPoint.x, npcPoint.y).setDepth(npcPoint.y + 1);
  scene.add
    .text(npcPoint.x, npcPoint.y - 60, "Bu Guru", {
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
    id: "education-teacher",
    type: "npc",
    label: "Bu Guru",
    prompt: "Bicara dengan Bu Guru",
    x: npcPoint.x,
    y: npcPoint.y - 8,
    radius: 92,
    once: false,
  });

  // ---- ECO companion -------------------------------------------------------
  const ecoPoint = map.groundAt(16.8, 13.0);
  const ecoGraphics = scene.add.graphics().setPosition(ecoPoint.x, ecoPoint.y).setDepth(ecoPoint.y + 1);

  // ---- water cells (pond shimmer) ------------------------------------------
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
      scale: 1.0,
      shirt: 0x9c5b8f,
      shirtDark: 0x74406a,
      pants: 0x4a5a78,
      hair: 0x2e2018,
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
    spawn: map.groundAt(14.6, 16.6),
    npc: { x: npcPoint.x, y: npcPoint.y },
    eco: { x: ecoPoint.x, y: ecoPoint.y },
    waterCells,
    update,
  };
}
