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
      drawBroadleaf(g, x, y, s, variant, paletteAccent, 1);
      break;
    case "tree-small":
      drawBroadleaf(g, x, y, s, variant, paletteAccent, 0.82);
      break;
    case "pine":
      isoTree(g, x, y, s, "pine");
      break;
    case "palm":
      isoTree(g, x, y, s, "palm");
      break;
    case "banana":
      drawBanana(g, x, y, s);
      break;
    case "bamboo":
      drawBamboo(g, x, y, s);
      break;
    case "ancient-tree":
      drawAncientTree(g, x, y, s);
      break;
    case "reed":
    case "fern-cluster":
      drawReed(g, x, y, s);
      break;
    case "flowering-bush":
      isoTree(g, x, y, s * 0.7, "bush");
      isoFlowers(g, x, y - 4, variant + 1);
      break;
    case "moss-rock":
      isoRock(g, x, y, s);
      g.fillStyle(0x6f9c4a, 0.55);
      g.fillEllipse(x, y - 5 * s, 16 * s, 7 * s);
      break;
    case "vine":
      drawVine(g, x, y, s);
      break;
    case "cart":
      drawCart(g, x, y, spanW);
      break;
    case "pot":
      drawPot(g, x, y, 0.9);
      break;
    case "planter":
      drawPlanter(g, x, y, spanW);
      break;
    case "chair":
      drawChair(g, x, y, 0.85);
      break;
    case "table":
      drawTable(g, x, y);
      break;
    case "trash-bin":
      drawTrashBin(g, x, y, variant);
      break;
    case "signpost":
      drawSignpost(g, x, y);
      break;
    case "haystack":
      drawHaystack(g, x, y);
      break;
    case "ruin-pillar":
      drawRuinPillar(g, x, y, variant);
      break;
    case "ruin-wall":
      drawRuinWall(g, x, y, spanW);
      break;
    case "standing-stone":
      drawStandingStone(g, x, y, s);
      break;
    case "statue":
      drawStatue(g, x, y);
      break;
    case "waterfall":
      drawWaterfall(g, x, y, spanW);
      break;
    case "cloud":
      drawCloud(g, x, y, spanW);
      break;
    case "mist":
      drawMist(g, x, y, spanW);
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
    // --- terrain + biome detail (world redesign) --------------------------
    case "rock-large":
      drawRockLarge(g, x, y, s * (spanW > 1 ? 1.2 : 1));
      break;
    case "cliff":
      drawCliff(g, x, y, Math.max(2, spanW));
      break;
    case "alpine-shrub":
      drawAlpineShrub(g, x, y, s);
      break;
    case "dry-grass":
      drawDryGrass(g, x, y, variant);
      break;
    case "wildflower":
      drawWildflower(g, x, y, variant);
      break;
    case "log-pile":
      drawLogPile(g, x, y, spanW);
      break;
    case "stump":
      drawStump(g, x, y, s);
      break;
    case "cobble":
      drawCobble(g, x, y, spanW);
      break;
    case "gravel":
      drawGravel(g, x, y, spanW);
      break;
    case "water-gauge":
      drawWaterGauge(g, x, y);
      break;
    case "dock":
      drawDock(g, x, y, spanW);
      break;
    case "sorting-station":
      drawSortingStation(g, x, y);
      break;
    case "awning":
      drawAwning(g, x, y, variant);
      break;
    case "crate-stack":
      drawCrateStack(g, x, y);
      break;
    case "basket":
      drawBasket(g, x, y);
      break;
    case "market-umbrella":
      drawMarketUmbrella(g, x, y, variant);
      break;
    case "solar-mast":
      drawSolarMast(g, x, y);
      break;
    case "battery-unit":
      drawBatteryUnit(g, x, y);
      break;
    case "obelisk":
      drawObelisk(g, x, y, variant);
      break;
    case "giant-root":
      drawGiantRoot(g, x, y, s);
      break;
    case "stone-wall":
      drawStoneWall(g, x, y, spanW);
      break;
    default:
      isoTree(g, x, y, 0.7, "bush");
      break;
  }
}

function drawBroadleaf(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  scale: number,
  variant: number,
  accent: number,
  size: number,
): void {
  const s = scale * size;
  if (variant % 5 === 1) {
    isoTree(g, x, y, s, "palm");
    return;
  }
  if (variant % 5 === 2) {
    isoTree(g, x, y, s, "pine");
    return;
  }
  isoTree(g, x, y, s, "round", mix(ISO_COLORS.leafMid, accent, variant % 5 === 3 ? 0.36 : 0.18));
}

function drawBamboo(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  isoShadow(g, x, y + 2, 14 * scale, 5 * scale, 0.17);
  for (let i = 0; i < 4; i += 1) {
    const bx = x - 9 * scale + i * 6 * scale;
    const h = (31 + (i % 2) * 8) * scale;
    g.fillStyle(0x5e8d42, 1);
    g.fillRect(bx, y - h, 3 * scale, h);
    g.fillStyle(0x8fbd5d, 0.9);
    g.fillRect(bx, y - h + 4 * scale, 3 * scale, 2 * scale);
    g.fillEllipse(bx + (i % 2 === 0 ? -3 : 5) * scale, y - h + 7 * scale, 13 * scale, 5 * scale);
  }
}

function drawBanana(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  isoShadow(g, x, y + 2, 17 * scale, 6 * scale, 0.18);
  g.fillStyle(ISO_COLORS.trunk, 1);
  g.fillRect(x - 3 * scale, y - 28 * scale, 6 * scale, 28 * scale);
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI * 2 * i) / 6;
    g.fillStyle(i % 2 ? 0x78b653 : 0x91c966, 1);
    g.fillEllipse(x + Math.cos(angle) * 12 * scale, y - 30 * scale + Math.sin(angle) * 7 * scale, 27 * scale, 9 * scale);
  }
  g.fillStyle(ISO_COLORS.gold, 0.9);
  g.fillCircle(x + 3 * scale, y - 19 * scale, 3 * scale);
}

function drawAncientTree(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  isoShadow(g, x, y + 3, 28 * scale, 10 * scale, 0.24);
  g.fillStyle(ISO_COLORS.trunkDark, 1);
  g.fillRoundedRect(x - 7 * scale, y - 45 * scale, 14 * scale, 45 * scale, 5 * scale);
  g.fillStyle(ISO_COLORS.wood, 0.7);
  g.fillRect(x - 3 * scale, y - 43 * scale, 3 * scale, 39 * scale);
  for (const [dx, dy, r] of [[0, -55, 27], [-21, -46, 20], [22, -48, 21], [-8, -69, 18], [14, -68, 17]] as const) {
    g.fillStyle(ISO_COLORS.leafDeep, 1);
    g.fillCircle(x + dx * scale, y + dy * scale, r * scale);
    g.fillStyle(ISO_COLORS.leafMid, 0.9);
    g.fillCircle(x + (dx - 4) * scale, y + (dy - 5) * scale, r * 0.74 * scale);
  }
}

function drawReed(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  for (let i = 0; i < 6; i += 1) {
    const rx = x - 12 * scale + i * 5 * scale;
    const h = (10 + (i % 3) * 4) * scale;
    g.lineStyle(1.6 * scale, i % 2 ? 0x577d42 : ISO_COLORS.leafMid, 0.9);
    g.beginPath();
    g.moveTo(rx, y);
    g.lineTo(rx + (i - 3) * scale, y - h);
    g.strokePath();
  }
}

function drawVine(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  g.lineStyle(2 * scale, ISO_COLORS.leafDark, 0.85);
  g.beginPath();
  g.moveTo(x - 11 * scale, y - 4 * scale);
  g.lineTo(x - 3 * scale, y - 18 * scale);
  g.lineTo(x + 7 * scale, y - 25 * scale);
  g.strokePath();
  g.fillStyle(ISO_COLORS.leafMid, 0.9);
  g.fillEllipse(x - 4 * scale, y - 16 * scale, 8 * scale, 4 * scale);
  g.fillEllipse(x + 6 * scale, y - 23 * scale, 8 * scale, 4 * scale);
}

function drawCart(g: Phaser.GameObjects.Graphics, x: number, y: number, spanW: number): void {
  isoShadow(g, x, y + 2, 24 * spanW, 8, 0.2);
  isoDiamond(g, x, y - 8, 20 * spanW, 9, ISO_COLORS.woodLight);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 20 * spanW, y - 17, 4, 14);
  g.fillRect(x + 16 * spanW, y - 17, 4, 14);
  g.fillCircle(x - 12 * spanW, y, 5);
  g.fillCircle(x + 12 * spanW, y, 5);
}

function drawPot(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  isoShadow(g, x, y + 1, 8 * scale, 3 * scale, 0.16);
  g.fillStyle(ISO_COLORS.roofTerracottaDark, 1);
  g.fillEllipse(x, y - 5 * scale, 11 * scale, 8 * scale);
  g.fillStyle(ISO_COLORS.roofTerracotta, 1);
  g.fillRect(x - 4 * scale, y - 8 * scale, 8 * scale, 7 * scale);
  g.fillStyle(ISO_COLORS.leafMid, 1);
  g.fillCircle(x, y - 12 * scale, 5 * scale);
}

function drawPlanter(g: Phaser.GameObjects.Graphics, x: number, y: number, spanW: number): void {
  isoShadow(g, x, y + 1, 14 * spanW, 5, 0.16);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRoundedRect(x - 12 * spanW, y - 10, 24 * spanW, 10, 3);
  for (let i = 0; i < Math.max(2, spanW * 2); i += 1) {
    g.fillStyle(i % 2 ? ISO_COLORS.leafMid : ISO_COLORS.ecoLight, 1);
    g.fillCircle(x - 8 * spanW + i * 8, y - 13, 4);
  }
}

function drawChair(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 6 * scale, y - 18 * scale, 3 * scale, 18 * scale);
  g.fillRect(x + 4 * scale, y - 11 * scale, 3 * scale, 11 * scale);
  g.fillStyle(ISO_COLORS.woodLight, 1);
  g.fillRect(x - 8 * scale, y - 11 * scale, 16 * scale, 4 * scale);
}

function drawTable(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  isoShadow(g, x, y + 1, 14, 5, 0.16);
  isoDiamond(g, x, y - 11, 15, 7, ISO_COLORS.woodLight);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 8, y - 10, 3, 10);
  g.fillRect(x + 5, y - 7, 3, 7);
}

function drawTrashBin(g: Phaser.GameObjects.Graphics, x: number, y: number, variant: number): void {
  const color = [ISO_COLORS.binGreen, ISO_COLORS.binBlue, ISO_COLORS.binOrange][variant % 3];
  isoShadow(g, x, y + 1, 8, 3, 0.16);
  g.fillStyle(color, 1);
  g.fillRoundedRect(x - 7, y - 18, 14, 18, 3);
  g.fillStyle(ISO_COLORS.outline, 0.55);
  g.fillRect(x - 8, y - 20, 16, 3);
}

function drawSignpost(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 2, y - 28, 4, 28);
  g.fillStyle(ISO_COLORS.woodLight, 1);
  g.fillRoundedRect(x - 16, y - 29, 24, 7, 2);
  g.fillRoundedRect(x - 7, y - 19, 23, 7, 2);
}

function drawHaystack(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  isoShadow(g, x, y + 2, 16, 6, 0.18);
  g.fillStyle(ISO_COLORS.goldDark, 1);
  g.fillEllipse(x, y - 7, 28, 16);
  g.fillStyle(ISO_COLORS.gold, 1);
  g.fillEllipse(x - 3, y - 11, 23, 13);
}

function drawRuinPillar(g: Phaser.GameObjects.Graphics, x: number, y: number, variant: number): void {
  isoShadow(g, x, y + 2, 11, 4, 0.2);
  g.fillStyle(ISO_COLORS.rockDark, 1);
  g.fillRect(x - 7, y - 34, 14, 34);
  g.fillStyle(ISO_COLORS.rock, 1);
  g.fillRect(x - 4, y - 32, 7, 28);
  g.fillStyle(variant % 2 ? ISO_COLORS.leafMid : ISO_COLORS.leafDark, 0.55);
  g.fillEllipse(x - 4, y - 20, 7, 13);
}

function drawRuinWall(g: Phaser.GameObjects.Graphics, x: number, y: number, spanW: number): void {
  isoShadow(g, x, y + 2, 17 * spanW, 6, 0.2);
  g.fillStyle(ISO_COLORS.rockDark, 1);
  g.fillRect(x - 17 * spanW, y - 20, 34 * spanW, 20);
  g.fillStyle(ISO_COLORS.rock, 1);
  for (let i = 0; i < spanW * 3; i += 1) {
    g.fillRoundedRect(x - 15 * spanW + i * 11, y - 18 - (i % 2) * 2, 10, 7, 1);
  }
}

function drawStandingStone(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  isoShadow(g, x, y + 2, 12 * scale, 5 * scale, 0.2);
  g.fillStyle(ISO_COLORS.rockDark, 1);
  g.fillEllipse(x, y - 19 * scale, 16 * scale, 35 * scale);
  g.fillStyle(ISO_COLORS.rock, 1);
  g.fillEllipse(x - 2 * scale, y - 21 * scale, 10 * scale, 29 * scale);
  g.fillStyle(ISO_COLORS.gold, 0.55);
  g.fillCircle(x, y - 19 * scale, 2 * scale);
}

function drawStatue(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  drawStandingStone(g, x, y, 1.15);
  g.fillStyle(ISO_COLORS.rock, 1);
  g.fillCircle(x, y - 34, 6);
  g.fillRect(x - 5, y - 28, 10, 15);
}

function drawWaterfall(g: Phaser.GameObjects.Graphics, x: number, y: number, spanW: number): void {
  g.fillStyle(ISO_COLORS.waterDeep, 0.75);
  g.fillRoundedRect(x - 15 * spanW, y - 36, 30 * spanW, 35, 7);
  g.fillStyle(ISO_COLORS.waterLight, 0.75);
  for (let i = 0; i < spanW * 2; i += 1) g.fillRect(x - 12 * spanW + i * 12, y - 34, 4, 29);
  g.fillStyle(ISO_COLORS.waterFoam, 0.8);
  g.fillEllipse(x, y, 24 * spanW, 7);
}

function drawCloud(g: Phaser.GameObjects.Graphics, x: number, y: number, spanW: number): void {
  g.fillStyle(0xffffff, 0.42);
  g.fillEllipse(x, y - 18, 35 * spanW, 13);
  g.fillEllipse(x - 12 * spanW, y - 21, 20 * spanW, 14);
  g.fillEllipse(x + 11 * spanW, y - 23, 24 * spanW, 15);
}

function drawMist(g: Phaser.GameObjects.Graphics, x: number, y: number, spanW: number): void {
  g.fillStyle(0xeaf4e4, 0.34);
  g.fillEllipse(x, y - 4, 34 * spanW, 10);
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

function drawRockLarge(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  isoShadow(g, x, y + 2, 20 * scale, 7 * scale, 0.22);
  g.fillStyle(ISO_COLORS.rockDark, 1);
  g.fillEllipse(x, y - 12 * scale, 28 * scale, 25 * scale);
  g.fillStyle(ISO_COLORS.rock, 1);
  g.fillEllipse(x - 3 * scale, y - 15 * scale, 20 * scale, 19 * scale);
  g.lineStyle(1.2 * scale, ISO_COLORS.rockDark, 0.65);
  g.lineBetween(x - 7 * scale, y - 19 * scale, x + 2 * scale, y - 8 * scale);
}

function drawCliff(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number): void {
  const half = 14 * width;
  isoShadow(g, x, y + 2, half, 8, 0.24);
  poly(g, [[x - half, y - 7], [x, y - 35], [x + half, y - 7], [x + half, y], [x, y - 15], [x - half, y]], ISO_COLORS.rockDark);
  poly(g, [[x - half + 4, y - 8], [x, y - 30], [x + half - 5, y - 8], [x, y - 15]], ISO_COLORS.rock);
  g.lineStyle(1.5, ISO_COLORS.rockDark, 0.7);
  for (let i = -1; i <= 1; i += 1) g.lineBetween(x + i * 12, y - 11, x + i * 7, y - 24);
}

function drawAlpineShrub(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  isoShadow(g, x, y + 1, 12 * scale, 4 * scale, 0.14);
  for (let i = 0; i < 4; i += 1) {
    g.fillStyle(i % 2 ? 0x617e50 : 0x78985b, 1);
    g.fillEllipse(x - 8 * scale + i * 5 * scale, y - 6 * scale - (i % 2) * 3 * scale, 10 * scale, 8 * scale);
  }
}

function drawDryGrass(g: Phaser.GameObjects.Graphics, x: number, y: number, variant: number): void {
  g.lineStyle(1.2, variant % 2 ? 0xc3a85e : 0x9c9550, 0.85);
  for (let i = 0; i < 6; i += 1) {
    g.lineBetween(x - 9 + i * 3, y, x - 8 + i * 3 + ((i + variant) % 3) * 2, y - 6 - (i % 3) * 2);
  }
}

function drawWildflower(g: Phaser.GameObjects.Graphics, x: number, y: number, variant: number): void {
  const colors = [0xf3d36b, 0xe889ad, 0x9ac7e3];
  g.lineStyle(1, ISO_COLORS.leafDark, 0.75);
  for (let i = 0; i < 4; i += 1) {
    const fx = x - 8 + i * 5;
    const fy = y - 4 - (i % 2) * 3;
    g.lineBetween(fx, y, fx, fy);
    g.fillStyle(colors[(i + variant) % colors.length], 1);
    g.fillCircle(fx, fy, 2.4);
    g.fillStyle(ISO_COLORS.gold, 1);
    g.fillCircle(fx, fy, 0.8);
  }
}

function drawLogPile(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number): void {
  isoShadow(g, x, y + 2, 18 * width, 6, 0.18);
  for (let i = 0; i < Math.max(2, width + 1); i += 1) {
    g.fillStyle(i % 2 ? ISO_COLORS.wood : ISO_COLORS.woodDark, 1);
    g.fillRoundedRect(x - 15 * width + i * 14, y - 8 - (i % 2) * 5, 20, 7, 3);
    g.fillStyle(ISO_COLORS.woodLight, 0.8);
    g.fillCircle(x - 6 * width + i * 14, y - 4 - (i % 2) * 5, 3);
  }
}

function drawStump(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  isoShadow(g, x, y + 1, 9 * scale, 3 * scale, 0.15);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 6 * scale, y - 12 * scale, 12 * scale, 12 * scale);
  g.fillStyle(ISO_COLORS.woodLight, 1);
  g.fillEllipse(x, y - 12 * scale, 12 * scale, 5 * scale);
  g.lineStyle(1, ISO_COLORS.woodDark, 0.7);
  g.strokeCircle(x, y - 12 * scale, 2.5 * scale);
}

function drawCobble(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number): void {
  for (let i = 0; i < Math.max(2, width * 2); i += 1) {
    g.fillStyle(i % 2 ? 0xbca88b : 0x9b8b75, 0.62);
    g.fillRoundedRect(x - 10 * width + (i % 4) * 6, y - 4 - Math.floor(i / 4) * 4, 5, 3, 1);
  }
}

function drawGravel(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number): void {
  g.fillStyle(ISO_COLORS.rockDark, 0.55);
  for (let i = 0; i < Math.max(3, width * 3); i += 1) {
    g.fillCircle(x - 10 * width + i * 6, y - 2 - (i % 2) * 2, 1.5 + (i % 3) * 0.5);
  }
}

function drawWaterGauge(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  isoShadow(g, x, y + 1, 11, 4, 0.16);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 2, y - 39, 4, 39);
  g.fillStyle(ISO_COLORS.paper, 1);
  g.fillRoundedRect(x - 7, y - 35, 14, 23, 2);
  g.fillStyle(ISO_COLORS.waterMid, 1);
  for (let i = 0; i < 5; i += 1) g.fillRect(x - 4, y - 31 + i * 4, 8, 1.3);
  g.fillStyle(ISO_COLORS.kioskRed, 1);
  g.fillCircle(x + 5, y - 22, 2);
}

function drawDock(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number): void {
  isoShadow(g, x, y + 2, 19 * width, 6, 0.2);
  isoDiamond(g, x, y - 4, 18 * width, 8, ISO_COLORS.woodLight);
  g.lineStyle(1.5, ISO_COLORS.woodDark, 0.8);
  for (let i = -1; i <= 1; i += 1) g.lineBetween(x + i * 12 * width, y - 6, x + i * 12 * width, y + 1);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 15 * width, y - 6, 3, 12);
  g.fillRect(x + 12 * width, y - 6, 3, 12);
}

function drawSortingStation(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  isoShadow(g, x, y + 2, 25, 8, 0.2);
  for (let i = 0; i < 3; i += 1) {
    const color = [ISO_COLORS.binGreen, ISO_COLORS.binBlue, ISO_COLORS.binOrange][i];
    g.fillStyle(color, 1);
    g.fillRoundedRect(x - 24 + i * 16, y - 24, 13, 24, 3);
    g.fillStyle(ISO_COLORS.outline, 0.5);
    g.fillRect(x - 25 + i * 16, y - 27, 15, 4);
  }
  g.fillStyle(ISO_COLORS.woodLight, 1);
  g.fillRect(x - 27, y - 37, 54, 5);
}

function drawAwning(g: Phaser.GameObjects.Graphics, x: number, y: number, variant: number): void {
  const color = [ISO_COLORS.kioskRed, ISO_COLORS.kioskOrange, ISO_COLORS.roofBlue][variant % 3];
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 14, y - 28, 3, 28);
  g.fillRect(x + 11, y - 28, 3, 28);
  poly(g, [[x - 19, y - 28], [x, y - 36], [x + 19, y - 28], [x, y - 21]], color);
}

function drawCrateStack(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  isoShadow(g, x, y + 1, 13, 5, 0.16);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 12, y - 16, 13, 16);
  g.fillRect(x + 1, y - 11, 12, 11);
  g.fillStyle(ISO_COLORS.woodLight, 1);
  g.fillRect(x - 10, y - 14, 9, 2);
  g.fillRect(x + 3, y - 9, 8, 2);
}

function drawBasket(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  isoShadow(g, x, y + 1, 8, 3, 0.14);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillEllipse(x, y - 5, 14, 10);
  g.fillStyle(ISO_COLORS.woodLight, 1);
  g.fillEllipse(x, y - 7, 10, 6);
  g.lineStyle(1.3, ISO_COLORS.woodDark, 0.85);
  g.strokeEllipse(x, y - 12, 8, 9);
}

function drawMarketUmbrella(g: Phaser.GameObjects.Graphics, x: number, y: number, variant: number): void {
  const color = [ISO_COLORS.kioskRed, ISO_COLORS.kioskOrange, ISO_COLORS.roofTeal][variant % 3];
  isoShadow(g, x, y + 1, 12, 4, 0.15);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 1.5, y - 30, 3, 30);
  poly(g, [[x - 18, y - 27], [x, y - 39], [x + 18, y - 27], [x, y - 21]], color);
  g.lineStyle(1, ISO_COLORS.cream, 0.55);
  g.lineBetween(x, y - 38, x, y - 22);
}

function drawSolarMast(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  isoShadow(g, x, y + 1, 12, 4, 0.16);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 2, y - 42, 4, 42);
  poly(g, [[x - 15, y - 41], [x + 14, y - 46], [x + 14, y - 28], [x - 15, y - 23]], ISO_COLORS.solar);
  g.lineStyle(1, ISO_COLORS.solarLight, 0.8);
  g.lineBetween(x - 10, y - 34, x + 10, y - 37);
}

function drawBatteryUnit(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  isoShadow(g, x, y + 1, 11, 4, 0.16);
  g.fillStyle(0x536575, 1);
  g.fillRoundedRect(x - 9, y - 26, 18, 26, 3);
  g.fillStyle(ISO_COLORS.solarLight, 0.8);
  g.fillRoundedRect(x - 5, y - 19, 10, 10, 2);
  g.fillStyle(ISO_COLORS.ecoLight, 1);
  g.fillRect(x - 2, y - 16, 4, 4);
}

function drawObelisk(g: Phaser.GameObjects.Graphics, x: number, y: number, variant: number): void {
  isoShadow(g, x, y + 2, 12, 5, 0.21);
  poly(g, [[x - 8, y], [x - 5, y - 39], [x + 3, y - 48], [x + 9, y - 4]], ISO_COLORS.rockDark);
  poly(g, [[x - 4, y - 4], [x - 2, y - 36], [x + 3, y - 43], [x + 5, y - 6]], ISO_COLORS.rock);
  g.fillStyle(variant % 2 ? ISO_COLORS.gold : ISO_COLORS.waterLight, 0.72);
  g.fillCircle(x, y - 24, 2.6);
}

function drawGiantRoot(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  g.lineStyle(4 * scale, ISO_COLORS.woodDark, 0.82);
  g.beginPath();
  g.moveTo(x - 17 * scale, y);
  g.lineTo(x - 6 * scale, y - 10 * scale);
  g.lineTo(x + 2 * scale, y - 4 * scale);
  g.lineTo(x + 16 * scale, y - 13 * scale);
  g.strokePath();
  g.lineStyle(2 * scale, ISO_COLORS.wood, 0.7);
  g.lineBetween(x - 8 * scale, y - 6 * scale, x - 15 * scale, y - 15 * scale);
  g.lineBetween(x + 4 * scale, y - 7 * scale, x + 8 * scale, y - 17 * scale);
}

function drawStoneWall(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number): void {
  isoShadow(g, x, y + 2, 18 * width, 6, 0.2);
  g.fillStyle(ISO_COLORS.rockDark, 1);
  g.fillRect(x - 17 * width, y - 19, 34 * width, 19);
  for (let i = 0; i < width * 3; i += 1) {
    g.fillStyle(i % 2 ? ISO_COLORS.rock : 0xa69f91, 1);
    g.fillRoundedRect(x - 15 * width + i * 11, y - 17 - (i % 2) * 4, 10, 7, 1);
  }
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

/**
 * Physical gateway drawn for every region exit, so a transition is a visible
 * structure rather than a floating circle. Purely decorative: exit ids,
 * destinations and unlock rules stay exactly as authored.
 */
export function drawStoryExitGate(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  accent: number,
  locked: boolean,
): void {
  isoShadow(g, x, y + 2, 24, 7, 0.18);
  // Stone footings + wooden posts.
  g.fillStyle(ISO_COLORS.rockDark, 1);
  g.fillEllipse(x - 22, y, 14, 6);
  g.fillEllipse(x + 22, y, 14, 6);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 26, y - 52, 6, 52);
  g.fillRect(x + 20, y - 52, 6, 52);
  // Lintel in the region accent.
  g.fillStyle(ISO_COLORS.woodLight, 1);
  g.fillRect(x - 31, y - 60, 62, 9);
  g.fillStyle(accent, 1);
  g.fillRect(x - 31, y - 57, 62, 3);
  // Hanging sign: green open, amber locked.
  g.fillStyle(locked ? 0xc58b3a : 0x4f9a5a, 1);
  g.fillRoundedRect(x - 9, y - 48, 18, 11, 3);
  g.fillStyle(ISO_COLORS.cream, 0.85);
  g.fillRect(x - 5, y - 45, 10, 1.6);
  g.fillRect(x - 5, y - 42, 7, 1.6);
  // Trailing vine for a lived-in look.
  g.fillStyle(ISO_COLORS.leafDark, 0.75);
  g.fillEllipse(x - 24, y - 44, 12, 6);
  g.fillEllipse(x + 22, y - 36, 10, 5);
}
