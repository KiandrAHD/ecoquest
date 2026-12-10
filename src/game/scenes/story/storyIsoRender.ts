import type Phaser from "phaser";
import {
  ISO,
  ISO_COLORS,
  isoBarrels,
  isoBench,
  isoBlock,
  isoDiamond,
  isoFlowers,
  isoGrassTufts,
  isoHouse,
  isoInfoBoard,
  isoMarketStall,
  isoRock,
  isoShadow,
  isoSolarPanels,
  isoStreetLamp,
  isoTree,
  isoWaterTile,
  poly,
} from "@/game/art/iso";
import {
  blockCoversTile,
  bridgeCoversTile,
  isWaterTile,
} from "@/data/story-mode/storyMapCollision";
import type {
  StoryBlock,
  StoryProp,
  StoryRegionMap,
} from "@/data/story-mode/regionMaps";
import { gridToScreen, type IsoProjection } from "./storyIso";

/**
 * Story Mode isometric terrain/prop painter.
 *
 * Consumes the existing logical map data (`blockers`, `water`, `paths`,
 * `props`) and draws it with the shared Campaign iso toolkit. Collision is
 * never derived from this file: the scene keeps using `storyCollisionPixels`.
 * Props are drawn at their authored foot anchor so depth sorting matches the
 * logical collision base.
 */

export type StoryTileKind = "grass" | "path" | "water" | "bridge" | "wall";

export function storyTileKindAt(map: StoryRegionMap, x: number, y: number): StoryTileKind {
  if (bridgeCoversTile(map.bridges ?? [], x, y)) return "bridge";
  if (isWaterTile(map, x, y)) return "water";
  if (blockCoversTile(map.blockers, x, y)) {
    return blockCoversTileKind(map, x, y) === "wall" ? "wall" : "grass";
  }
  if (blockCoversTile(map.paths ?? [], x, y)) return "path";
  return "grass";
}

function blockCoversTileKind(map: StoryRegionMap, x: number, y: number): StoryBlock["kind"] {
  const block = map.blockers.find(
    (item) => x >= item.x && x < item.x + item.w && y >= item.y && y < item.y + item.h,
  );
  return block?.kind ?? "path";
}

/** Screen centre of one grid tile. */
export function storyTileScreen(
  p: IsoProjection,
  gx: number,
  gy: number,
  elevation = 0,
): { x: number; y: number } {
  return gridToScreen(p, gx + 0.5, gy + 0.5, elevation);
}

/** Screen foot anchor (bottom vertex of the authored footprint). */
export function storyPropFoot(p: IsoProjection, prop: StoryProp): { x: number; y: number } {
  const w = prop.w ?? 1;
  return gridToScreen(p, prop.x + w / 2, prop.y + 1);
}

export function storyBlockFoot(p: IsoProjection, block: StoryBlock): { x: number; y: number } {
  return gridToScreen(p, block.x + block.w / 2, block.y + block.h);
}

function mix(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const clamp = (v: number): number => Math.max(0, Math.min(255, Math.round(v)));
  return (
    (clamp(ar + (br - ar) * t) << 16) |
    (clamp(ag + (bg - ag) * t) << 8) |
    clamp(ab + (bb - ab) * t)
  );
}

/**
 * Paints every terrain tile, back-to-front by `gx + gy`. Water is recessed a
 * few pixels so the riverbank reads; bridges are walkable wood diamonds.
 * Deliberately flat (no per-tile height): Story maps are authored as flat
 * rectangles, so adding fake elevation would desync foot anchors.
 * `ponytail:` flat tiles; add per-tile elevation when maps author heights.
 */
export function drawStoryTerrain(
  g: Phaser.GameObjects.Graphics,
  map: StoryRegionMap,
  p: IsoProjection,
): void {
  const grassBase = map.palette.ground;
  const grassAlt = map.palette.groundAlt;
  const maxSum = map.cols + map.rows;

  for (let sum = 0; sum < maxSum; sum += 1) {
    for (let gx = 0; gx < map.cols; gx += 1) {
      const gy = sum - gx;
      if (gy < 0 || gy >= map.rows) continue;
      const centre = storyTileScreen(p, gx, gy);
      const kind = storyTileKindAt(map, gx, gy);
      if (kind === "water") {
        isoWaterTile(g, centre.x, centre.y, 6, gx * 3 + gy);
        continue;
      }
      if (kind === "bridge") {
        isoBlock(g, centre.x, centre.y, ISO_COLORS.woodLight, 3, 10, {
          left: ISO_COLORS.woodDark,
          right: ISO_COLORS.wood,
        });
        continue;
      }
      let top = grassBase;
      if (kind === "path") top = map.palette.path;
      else if (kind === "wall") top = mix(map.palette.wall, ISO_COLORS.leafDark, 0.45);
      else if ((gx * 7 + gy * 13) % 5 === 0) top = grassAlt;
      isoBlock(g, centre.x, centre.y, top, 0);

      if (kind === "grass" && (gx * 5 + gy * 11) % 17 === 0) {
        isoGrassTufts(g, centre.x, centre.y + 4, gx + gy);
      }
    }
  }
}

/**
 * Draws a blocker footprint: forest masses become clustered trees, buildings
 * a single house, rocks a clustered boulder. One Graphics per authored block is
 * enough because the player can never stand inside the footprint.
 */
export function drawStoryBlocker(
  g: Phaser.GameObjects.Graphics,
  block: StoryBlock,
  p: IsoProjection,
  variant: number,
): void {
  if (block.kind === "wall" || block.kind === "path") return;

  const centre = storyTileScreen(p, block.x + block.w / 2 - 0.5, block.y + block.h / 2 - 0.5);

  if (block.kind === "building") {
    isoHouse(g, centre.x, centre.y + ISO.tileH / 4, {
      wallW: 44 * Math.max(1, Math.min(block.w, 6) / 3),
      wallH: 38,
      roofH: 24,
      roof: variant % 3 === 0 ? ISO_COLORS.roofTerracotta : variant % 3 === 1 ? ISO_COLORS.roofBlue : ISO_COLORS.roofTeal,
      roofSide:
        variant % 3 === 0
          ? ISO_COLORS.roofTerracottaDark
          : variant % 3 === 1
            ? ISO_COLORS.roofBlueDark
            : ISO_COLORS.roofTealDark,
      windows: [
        { side: "left", offset: 2, y: 0 },
        { side: "right", offset: 0, y: 0, lit: true },
      ],
    });
    return;
  }

  if (block.kind === "rock") {
    const count = Math.max(1, Math.round(block.w * block.h * 0.6));
    for (let i = 0; i < count; i += 1) {
      const tx = block.x + 0.5 + (i * 1.7) % Math.max(1, block.w);
      const ty = block.y + 0.5 + ((i * 2.3) % Math.max(1, block.h));
      const at = storyTileScreen(p, tx, ty);
      isoRock(g, at.x, at.y + 4, 0.9 + ((i * 3) % 4) * 0.15);
    }
    return;
  }

  // Forest mass: one tree per ~2 tiles, drawn into the block's single layer.
  const stepX = block.w >= 2 ? 1.6 : 1;
  const stepY = block.h >= 2 ? 1.6 : 1;
  for (let ty = block.y + 0.4; ty < block.y + block.h; ty += stepY) {
    for (let tx = block.x + 0.4; tx < block.x + block.w; tx += stepX) {
      const at = storyTileScreen(p, tx, ty);
      const pine = (Math.round(tx * 7 + ty * 11) + variant) % 4 === 0;
      const scale = 0.82 + ((Math.round(tx + ty) + variant) % 4) * 0.1;
      if (pine) isoTree(g, at.x, at.y + 6, scale, "pine");
      else isoTree(g, at.x, at.y + 6, scale, "round", ISO_COLORS.leafMid);
    }
  }
}

const PROP_SCALE: Partial<Record<string, number>> = {
  "tree-large": 1,
  "tree-small": 0.72,
  bush: 0.7,
};

function propScale(prop: StoryProp): number {
  return (PROP_SCALE[prop.kind] ?? 1) * (prop.scale ?? 1);
}

/** Draws one prop at its authored foot anchor. */
export function drawStoryProp(
  g: Phaser.GameObjects.Graphics,
  prop: StoryProp,
  p: IsoProjection,
  paletteAccent: number,
): void {
  const foot = storyPropFoot(p, prop);
  const x = foot.x;
  const y = foot.y;
  const s = propScale(prop);
  const variant = prop.variant ?? 0;
  const spanW = prop.w ?? 1;

  switch (prop.kind) {
    case "tree-large":
      isoTree(g, x, y, s, "round", mix(ISO_COLORS.leafMid, paletteAccent, 0.18));
      break;
    case "tree-small":
      isoTree(g, x, y, s, "round", mix(ISO_COLORS.leafMid, paletteAccent, 0.12));
      break;
    case "sick-tree":
      isoTree(g, x, y, s, "round", 0xb59a5c);
      break;
    case "bush":
    case "fern":
      isoTree(g, x, y, s, "bush");
      break;
    case "flowers":
      isoFlowers(g, x, y, variant + spanW);
      break;
    case "garden-bed":
      isoShadow(g, x, y, 26 * spanW, 10, 0.12);
      g.fillStyle(ISO_COLORS.soilDark, 1);
      isoDiamond(g, x, y - 2, 26 * Math.min(spanW, 2), 10, ISO_COLORS.soilDark);
      for (let i = 0; i < 4; i += 1) {
        g.fillStyle(i % 2 === 0 ? ISO_COLORS.leafMid : ISO_COLORS.ecoLight, 1);
        g.fillCircle(x - 14 + i * 9, y - 6, 3);
      }
      break;
    case "fence":
    case "gate":
      drawFence(g, x, y, spanW);
      break;
    case "bench":
      isoBench(g, x, y, 1);
      break;
    case "lamp":
      isoStreetLamp(g, x, y, 1);
      break;
    case "sign":
      isoInfoBoard(g, x, y, 0.7);
      break;
    case "board":
      isoInfoBoard(g, x, y, 1);
      break;
    case "crate":
      isoBarrels(g, x, y, 0.9);
      break;
    case "barrel":
      isoBarrels(g, x, y, 0.8);
      break;
    case "stall":
      isoMarketStall(g, x, y, {
        canopy: variant % 2 === 0 ? ISO_COLORS.kioskRed : ISO_COLORS.kioskOrange,
        scale: 0.95,
      });
      break;
    case "well":
      drawWell(g, x, y);
      break;
    case "house-small":
      isoHouse(g, x, y, {
        wallW: 46,
        wallH: 34,
        roofH: 22,
        roof: variant % 3 === 0 ? ISO_COLORS.roofTerracotta : variant % 3 === 1 ? ISO_COLORS.roofGreen : ISO_COLORS.roofBlue,
        roofSide:
          variant % 3 === 0
            ? ISO_COLORS.roofTerracottaDark
            : variant % 3 === 1
              ? ISO_COLORS.roofGreenDark
              : ISO_COLORS.roofBlueDark,
        windows: [{ side: "left", offset: 3, y: 0 }],
      });
      break;
    case "barn":
      isoHouse(g, x, y, {
        wallW: 74,
        wallH: 44,
        roofH: 26,
        wall: ISO_COLORS.wallWarm,
        roof: ISO_COLORS.roofTerracotta,
        roofSide: ISO_COLORS.roofTerracottaDark,
      });
      break;
    case "hedge":
      for (let i = 0; i < Math.max(1, Math.round(spanW)); i += 1) {
        const at = gridToScreen(p, prop.x + i + 0.5, prop.y + 1);
        isoTree(g, at.x, at.y, 0.55, "bush");
      }
      break;
    case "rock-cluster":
      isoRock(g, x, y, s);
      isoRock(g, x - 14, y + 3, s * 0.65);
      break;
    case "solar-panel":
      isoSolarPanels(g, x, y - 3, Math.max(2, Math.round(spanW)), 2, 0.9);
      break;
    case "silt-mound":
      isoShadow(g, x, y, 18 * spanW, 8, 0.16);
      isoDiamond(g, x, y, 18 * spanW, 8, ISO_COLORS.soilDark);
      g.fillStyle(ISO_COLORS.soil, 0.8);
      g.fillCircle(x - 6, y - 2, 3);
      break;
    case "algae-patch":
      isoDiamond(g, x, y, 17 * spanW, 7, 0x6f9c4a, 0.7);
      g.fillStyle(0x9bc46a, 0.75);
      g.fillCircle(x - 8, y - 1, 3);
      g.fillCircle(x + 7, y + 1, 2.5);
      break;
    case "river-foam":
      g.fillStyle(ISO_COLORS.waterFoam, 0.7);
      g.fillEllipse(x, y, 22 * spanW, 6);
      g.fillEllipse(x - 10, y - 3, 10, 4);
      break;
    case "compass-stone":
      isoRock(g, x, y, 1.1);
      g.fillStyle(ISO_COLORS.gold, 1);
      g.fillCircle(x, y - 8, 3);
      break;
    case "logbook":
      g.fillStyle(ISO_COLORS.woodDark, 1);
      g.fillRoundedRect(x - 8, y - 8, 16, 7, 2);
      g.fillStyle(ISO_COLORS.cream, 1);
      g.fillRoundedRect(x - 6, y - 7, 12, 4, 1);
      break;
    case "fallen-log":
      isoShadow(g, x, y, 22 * spanW, 7, 0.16);
      g.fillStyle(ISO_COLORS.woodDark, 1);
      g.fillRoundedRect(x - 20 * spanW, y - 8, 40 * spanW, 8, 4);
      g.fillStyle(ISO_COLORS.woodLight, 1);
      g.fillEllipse(x + 19 * spanW, y - 4, 5, 7);
      break;
    case "mushrooms":
      for (let i = 0; i < 3; i += 1) {
        const mx = x - 8 + i * 8;
        g.fillStyle(ISO_COLORS.cream, 1);
        g.fillRect(mx, y - 5, 2, 5);
        g.fillStyle(variant % 2 === 0 ? 0xd06a4a : ISO_COLORS.gold, 1);
        g.fillEllipse(mx + 1, y - 5, 7, 3.2);
      }
      break;
    case "roots":
      g.lineStyle(2, ISO_COLORS.woodDark, 0.8);
      for (let i = 0; i < 3; i += 1) {
        g.beginPath();
        g.moveTo(x - 12 + i * 9, y);
        g.lineTo(x - 6 + i * 9, y - 7);
        g.lineTo(x - 2 + i * 9, y - 3);
        g.strokePath();
      }
      break;
    case "canopy-shadow":
      g.fillStyle(ISO_COLORS.shadow, 0.16);
      g.fillEllipse(x, y, 44 * Math.min(spanW, 3), 17);
      break;
    case "arch-gate":
      drawArchGate(g, x, y, spanW);
      break;
    default:
      isoTree(g, x, y, 0.7, "bush");
      break;
  }
}

function drawFence(g: Phaser.GameObjects.Graphics, x: number, y: number, spanW: number): void {
  const posts = Math.max(1, Math.round(spanW));
  for (let i = 0; i < posts; i += 1) {
    const px = x - (posts - 1) * 10 + i * 20;
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillRect(px - 1.5, y - 16, 3, 16);
  }
  g.lineStyle(2, ISO_COLORS.wood, 1);
  g.beginPath();
  g.moveTo(x - (posts - 1) * 10, y - 11);
  g.lineTo(x + (posts - 1) * 10, y - 11);
  g.moveTo(x - (posts - 1) * 10, y - 5);
  g.lineTo(x + (posts - 1) * 10, y - 5);
  g.strokePath();
}

function drawWell(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  isoShadow(g, x, y + 2, 22, 8, 0.18);
  isoDiamond(g, x, y, 22, 10, ISO_COLORS.rockDark);
  isoDiamond(g, x, y - 3, 16, 7, ISO_COLORS.waterDeep);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 16, y - 26, 3, 24);
  g.fillRect(x + 13, y - 26, 3, 24);
  g.fillStyle(ISO_COLORS.woodLight, 1);
  g.fillRect(x - 18, y - 28, 36, 4);
  g.fillStyle(ISO_COLORS.roofTerracotta, 1);
  poly(g, [
    [x - 20, y - 28],
    [x, y - 38],
    [x + 20, y - 28],
  ], ISO_COLORS.roofTerracotta);
}

function drawArchGate(g: Phaser.GameObjects.Graphics, x: number, y: number, spanW: number): void {
  const half = 18 * Math.max(1, Math.min(spanW, 3));
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - half, y - 42, 5, 42);
  g.fillRect(x + half - 5, y - 42, 5, 42);
  g.fillStyle(ISO_COLORS.woodLight, 1);
  g.fillRect(x - half - 4, y - 48, half * 2 + 8, 8);
  g.fillStyle(ISO_COLORS.leafDark, 1);
  g.fillEllipse(x - half + 2, y - 48, 18, 8);
  g.fillEllipse(x + half - 2, y - 48, 18, 8);
}
