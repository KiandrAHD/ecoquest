import Phaser from "phaser";

/**
 * Procedural 2.5D environment textures for Story Mode.
 *
 * Every texture is generated once into the Phaser texture cache and reused by
 * every map, so no display object is recreated per frame and no external art
 * asset is required. The style is a cohesive stylized top-down 2.5D: soft
 * painted-looking gradients, layered foliage, drop shadows and warm highlights.
 *
 * `ponytail:` these are documented development placeholders. The function
 * signatures and texture keys are stable, so a future commissioned tileset can
 * replace the drawing bodies without touching the scene.
 */

export interface StoryWorldPalette {
  ground: number;
  groundAlt: number;
  path: number;
  water: number;
  wall: number;
  accent: number;
  /** Optional deep tone for shadows/borders. */
  deep?: number;
}

type Hex = number;

function rgb(color: Hex): { r: number; g: number; b: number } {
  return { r: (color >> 16) & 0xff, g: (color >> 8) & 0xff, b: color & 0xff };
}

function css(color: Hex, alpha = 1): string {
  const { r, g, b } = rgb(color);
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

function shade(color: Hex, amount: number): Hex {
  const { r, g, b } = rgb(color);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  return (
    (clamp(r + (t - r) * p) << 16) | (clamp(g + (t - g) * p) << 8) | clamp(b + (t - b) * p)
  );
}

/** Deterministic pseudo-random so textures look identical on every reload. */
function makeRandom(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function withTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  draw(ctx);
  texture.refresh();
}

// --- ground tiles ---------------------------------------------------------

const TILE = 64;

function drawGrassTile(ctx: CanvasRenderingContext2D, palette: StoryWorldPalette, seed: number): void {
  const rand = makeRandom(seed);
  const base = css(palette.ground);
  const grad = ctx.createLinearGradient(0, 0, TILE, TILE);
  grad.addColorStop(0, css(shade(palette.ground, 0.06)));
  grad.addColorStop(0.5, base);
  grad.addColorStop(1, css(shade(palette.ground, -0.05)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, TILE, TILE);

  // Soft organic patches for painterly variation.
  for (let i = 0; i < 5; i += 1) {
    const cx = rand() * TILE;
    const cy = rand() * TILE;
    const r = 8 + rand() * 14;
    const patch = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    patch.addColorStop(0, css(palette.groundAlt, 0.35));
    patch.addColorStop(1, css(palette.groundAlt, 0));
    ctx.fillStyle = patch;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Grass blades with a lit top and shadowed base.
  ctx.lineCap = "round";
  for (let i = 0; i < 22; i += 1) {
    const x = rand() * TILE;
    const y = rand() * TILE;
    const h = 3 + rand() * 4;
    ctx.strokeStyle = css(shade(palette.ground, 0.16), 0.55);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.6, y - h);
    ctx.stroke();
    ctx.strokeStyle = css(shade(palette.ground, -0.18), 0.35);
    ctx.beginPath();
    ctx.moveTo(x + 0.6, y - h);
    ctx.lineTo(x + 1.2, y - h * 0.3);
    ctx.stroke();
  }

  // Tiny flowers/pebbles for detail.
  for (let i = 0; i < 3; i += 1) {
    const x = rand() * TILE;
    const y = rand() * TILE;
    ctx.fillStyle = css(palette.accent, 0.5);
    ctx.beginPath();
    ctx.arc(x, y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPathTile(ctx: CanvasRenderingContext2D, palette: StoryWorldPalette, seed: number): void {
  const rand = makeRandom(seed);
  const grad = ctx.createLinearGradient(0, 0, 0, TILE);
  grad.addColorStop(0, css(shade(palette.path, 0.1)));
  grad.addColorStop(1, css(shade(palette.path, -0.08)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, TILE, TILE);
  // Dirt speckles and small stones.
  for (let i = 0; i < 16; i += 1) {
    const x = rand() * TILE;
    const y = rand() * TILE;
    ctx.fillStyle = css(shade(palette.path, rand() > 0.5 ? 0.18 : -0.16), 0.4);
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + rand() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Soft worn edges.
  ctx.fillStyle = css(shade(palette.path, -0.18), 0.18);
  ctx.fillRect(0, 0, TILE, 3);
  ctx.fillRect(0, TILE - 3, TILE, 3);
}

// --- water ----------------------------------------------------------------

const WATER_W = 128;
const WATER_H = 64;

function drawWaterFrame(ctx: CanvasRenderingContext2D, palette: StoryWorldPalette, frame: number): void {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_H);
  grad.addColorStop(0, css(shade(palette.water, 0.16)));
  grad.addColorStop(0.55, css(palette.water));
  grad.addColorStop(1, css(shade(palette.water, -0.2)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WATER_W, WATER_H);

  const rand = makeRandom(97);
  const offset = (frame * 12) % WATER_W;
  for (let i = 0; i < 10; i += 1) {
    const y = 6 + rand() * (WATER_H - 12);
    const x = (rand() * WATER_W + offset) % WATER_W;
    ctx.strokeStyle = css(0xffffff, 0.28);
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 8, y - 3, x + 18, y);
    ctx.stroke();
  }
  // Sparkle highlights.
  for (let i = 0; i < 5; i += 1) {
    const x = (rand() * WATER_W + offset * 0.5) % WATER_W;
    const y = rand() * WATER_H;
    ctx.fillStyle = css(0xffffff, 0.5);
    ctx.beginPath();
    ctx.arc(x, y, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- trees / rocks / buildings -------------------------------------------

const TREE_W = 96;
const TREE_H = 128;

function drawTree(ctx: CanvasRenderingContext2D, palette: StoryWorldPalette, variant: number): void {
  // Ground shadow (foot anchor is the bottom-centre).
  const shadow = ctx.createRadialGradient(TREE_W / 2, TREE_H - 12, 2, TREE_W / 2, TREE_H - 12, 34);
  shadow.addColorStop(0, "rgba(20,40,26,0.42)");
  shadow.addColorStop(1, "rgba(20,40,26,0)");
  ctx.fillStyle = shadow;
  ctx.fillRect(0, TREE_H - 46, TREE_W, 46);

  // Trunk with a lit edge.
  const trunkX = TREE_W / 2;
  const trunkGrad = ctx.createLinearGradient(trunkX - 9, 0, trunkX + 9, 0);
  trunkGrad.addColorStop(0, css(shade(palette.wall, -0.3)));
  trunkGrad.addColorStop(0.55, css(palette.wall));
  trunkGrad.addColorStop(1, css(shade(palette.wall, 0.18)));
  ctx.fillStyle = trunkGrad;
  ctx.beginPath();
  ctx.moveTo(trunkX - 9, TREE_H - 6);
  ctx.quadraticCurveTo(trunkX - 6, TREE_H - 44, trunkX - 5, TREE_H - 62);
  ctx.lineTo(trunkX + 5, TREE_H - 62);
  ctx.quadraticCurveTo(trunkX + 6, TREE_H - 44, trunkX + 9, TREE_H - 6);
  ctx.closePath();
  ctx.fill();

  const canopyBase = palette.accent;
  const light = shade(canopyBase, 0.26);
  const dark = shade(canopyBase, -0.34);
  const blobs: Array<[number, number, number]> = [
    [48, 54, 34],
    [26, 66, 24],
    [70, 66, 24],
    [38, 34, 26],
    [60, 38, 22],
    [48, 74, 20],
  ];
  // Shadowed underlayer.
  ctx.fillStyle = css(dark);
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y + 6, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mid layer.
  ctx.fillStyle = css(canopyBase);
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lit highlights on the upper-left (natural light from top-left).
  const highlight = ctx.createRadialGradient(40, 32, 4, 40, 32, 46);
  highlight.addColorStop(0, css(light, 0.85));
  highlight.addColorStop(1, css(light, 0));
  ctx.fillStyle = highlight;
  ctx.beginPath();
  ctx.arc(44, 40, 44, 0, Math.PI * 2);
  ctx.fill();
  // Leaf detail dots.
  const rand = makeRandom(300 + variant * 17);
  for (let i = 0; i < 26; i += 1) {
    const x = 18 + rand() * 60;
    const y = 20 + rand() * 60;
    ctx.fillStyle = css(rand() > 0.5 ? light : dark, 0.5);
    ctx.beginPath();
    ctx.arc(x, y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

const ROCK_W = 80;
const ROCK_H = 64;

function drawRock(ctx: CanvasRenderingContext2D, palette: StoryWorldPalette): void {
  const shadow = ctx.createRadialGradient(ROCK_W / 2, ROCK_H - 8, 2, ROCK_W / 2, ROCK_H - 8, 26);
  shadow.addColorStop(0, "rgba(20,40,26,0.4)");
  shadow.addColorStop(1, "rgba(20,40,26,0)");
  ctx.fillStyle = shadow;
  ctx.fillRect(0, ROCK_H - 30, ROCK_W, 30);

  const stone = 0x8a857c;
  const grad = ctx.createLinearGradient(0, 0, ROCK_W, ROCK_H);
  grad.addColorStop(0, css(shade(stone, 0.24)));
  grad.addColorStop(0.6, css(stone));
  grad.addColorStop(1, css(shade(stone, -0.28)));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(12, ROCK_H - 8);
  ctx.quadraticCurveTo(4, 30, 26, 16);
  ctx.quadraticCurveTo(48, 4, 66, 20);
  ctx.quadraticCurveTo(78, 34, 68, ROCK_H - 8);
  ctx.closePath();
  ctx.fill();
  // Facets.
  ctx.strokeStyle = css(shade(stone, -0.4), 0.5);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(30, 20);
  ctx.lineTo(38, 44);
  ctx.lineTo(26, ROCK_H - 10);
  ctx.stroke();
  // Moss highlight.
  ctx.fillStyle = css(palette.accent, 0.4);
  ctx.beginPath();
  ctx.ellipse(26, 22, 10, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

const HOUSE_W = 160;
const HOUSE_H = 176;

function drawHouse(ctx: CanvasRenderingContext2D, palette: StoryWorldPalette, variant: number): void {
  const wallColor = variant % 2 === 0 ? 0xf2e2c4 : 0xe8d3b0;
  const roofColor = variant % 3 === 0 ? 0xb5543f : variant % 3 === 1 ? 0x8f4a3a : 0x9a6a3a;

  const shadow = ctx.createRadialGradient(HOUSE_W / 2, HOUSE_H - 10, 4, HOUSE_W / 2, HOUSE_H - 10, 70);
  shadow.addColorStop(0, "rgba(20,40,26,0.34)");
  shadow.addColorStop(1, "rgba(20,40,26,0)");
  ctx.fillStyle = shadow;
  ctx.fillRect(0, HOUSE_H - 56, HOUSE_W, 56);

  // Wall body.
  const wallGrad = ctx.createLinearGradient(0, 60, 0, HOUSE_H - 8);
  wallGrad.addColorStop(0, css(shade(wallColor, 0.12)));
  wallGrad.addColorStop(1, css(shade(wallColor, -0.16)));
  ctx.fillStyle = wallGrad;
  ctx.fillRect(22, 74, HOUSE_W - 44, HOUSE_H - 82);

  // Roof (trapezoid with a lit ridge and shadowed eave).
  const roofGrad = ctx.createLinearGradient(0, 12, 0, 84);
  roofGrad.addColorStop(0, css(shade(roofColor, 0.22)));
  roofGrad.addColorStop(1, css(shade(roofColor, -0.24)));
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(10, 82);
  ctx.lineTo(HOUSE_W / 2, 12);
  ctx.lineTo(HOUSE_W - 10, 82);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(shade(roofColor, -0.35), 0.6);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, 82);
  ctx.lineTo(HOUSE_W - 10, 82);
  ctx.stroke();

  // Door + windows.
  ctx.fillStyle = css(palette.wall);
  ctx.fillRect(HOUSE_W / 2 - 14, HOUSE_H - 62, 28, 54);
  ctx.fillStyle = css(shade(palette.wall, 0.28));
  ctx.fillRect(HOUSE_W / 2 - 12, HOUSE_H - 60, 24, 50);
  const windowGlow = css(0xffe9a8, 0.95);
  ctx.fillStyle = windowGlow;
  ctx.fillRect(40, 96, 26, 24);
  ctx.fillRect(HOUSE_W - 66, 96, 26, 24);
  ctx.strokeStyle = css(palette.wall, 0.9);
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 96, 26, 24);
  ctx.strokeRect(HOUSE_W - 66, 96, 26, 24);

  // Foundation band.
  ctx.fillStyle = css(shade(palette.wall, -0.2), 0.55);
  ctx.fillRect(22, HOUSE_H - 12, HOUSE_W - 44, 6);
}

// --- registry -------------------------------------------------------------

export interface StoryTextureKeys {
  grass: string[];
  path: string[];
  water: string[];
  tree: string[];
  rock: string;
  house: string[];
}

const cache = new Map<string, StoryTextureKeys>();

/**
 * Generates (once per palette) and returns the texture keys the world scene
 * should use for this region. Keys are namespaced by a palette signature so two
 * regions with different colours never share stale art.
 */
export function storyTextureSignature(palette: StoryWorldPalette): string {
  return `${palette.ground.toString(16)}-${palette.groundAlt.toString(16)}-${palette.path.toString(16)}-${palette.water.toString(16)}-${palette.wall.toString(16)}-${palette.accent.toString(16)}`;
}

export function ensureStoryTextures(scene: Phaser.Scene, palette: StoryWorldPalette): StoryTextureKeys {
  const signature = storyTextureSignature(palette);
  const cached = cache.get(signature);
  if (cached) return cached;

  const grass: string[] = [];
  for (let i = 0; i < 3; i += 1) {
    const key = `story-grass-${signature}-${i}`;
    withTexture(scene, key, TILE, TILE, (ctx) => drawGrassTile(ctx, palette, 101 + i * 31));
    grass.push(key);
  }

  const path: string[] = [];
  for (let i = 0; i < 2; i += 1) {
    const key = `story-path-${signature}-${i}`;
    withTexture(scene, key, TILE, TILE, (ctx) => drawPathTile(ctx, palette, 211 + i * 13));
    path.push(key);
  }

  const water: string[] = [];
  for (let i = 0; i < 4; i += 1) {
    const key = `story-water-${signature}-${i}`;
    withTexture(scene, key, WATER_W, WATER_H, (ctx) => drawWaterFrame(ctx, palette, i));
    water.push(key);
  }

  const tree: string[] = [];
  for (let i = 0; i < 2; i += 1) {
    const key = `story-tree-${signature}-${i}`;
    withTexture(scene, key, TREE_W, TREE_H, (ctx) => drawTree(ctx, palette, i));
    tree.push(key);
  }

  const rock = `story-rock-${signature}`;
  withTexture(scene, rock, ROCK_W, ROCK_H, (ctx) => drawRock(ctx, palette));

  const house: string[] = [];
  for (let i = 0; i < 3; i += 1) {
    const key = `story-house-${signature}-${i}`;
    withTexture(scene, key, HOUSE_W, HOUSE_H, (ctx) => drawHouse(ctx, palette, i));
    house.push(key);
  }

  const keys: StoryTextureKeys = { grass, path, water, tree, rock, house };
  cache.set(signature, keys);
  return keys;
}

/** Registers a repeating water animation from the generated frames. */
export function ensureWaterAnimation(scene: Phaser.Scene, keys: StoryTextureKeys): string {
  const animKey = `story-water-anim-${keys.water[0]}`;
  if (!scene.anims.exists(animKey)) {
    scene.anims.create({
      key: animKey,
      frames: keys.water.map((frame) => ({ key: frame })),
      frameRate: 3,
      repeat: -1,
    });
  }
  return animKey;
}

/** Soft screen-space vignette + warm light, drawn once and stretched to the camera. */
export function ensureAmbientTexture(scene: Phaser.Scene): string {
  const key = "story-ambient-overlay";
  withTexture(scene, key, 256, 256, (ctx) => {
    // Warm sunlight pool from the top-left.
    const sun = ctx.createRadialGradient(70, 46, 8, 70, 46, 240);
    sun.addColorStop(0, "rgba(255,241,196,0.22)");
    sun.addColorStop(1, "rgba(255,241,196,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 256, 256);
    // Vignette: transparent centre, cool dark edges.
    const vignette = ctx.createRadialGradient(128, 128, 60, 128, 128, 182);
    vignette.addColorStop(0, "rgba(18,36,26,0)");
    vignette.addColorStop(1, "rgba(18,36,26,0.42)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, 256, 256);
  });
  return key;
}

/** Tiny leaf particle sprite. */
export function ensureLeafTexture(scene: Phaser.Scene, palette: StoryWorldPalette): string {
  const key = `story-leaf-${palette.accent.toString(16)}`;
  withTexture(scene, key, 18, 18, (ctx) => {
    const grad = ctx.createLinearGradient(2, 2, 16, 16);
    grad.addColorStop(0, css(shade(palette.accent, 0.3)));
    grad.addColorStop(1, css(shade(palette.accent, -0.2)));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(9, 1);
    ctx.quadraticCurveTo(17, 9, 9, 17);
    ctx.quadraticCurveTo(1, 9, 9, 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = css(shade(palette.accent, -0.45), 0.7);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(9, 2);
    ctx.lineTo(9, 16);
    ctx.stroke();
  });
  return key;
}

export const STORY_TEXTURE_DIMENSIONS = {
  tile: TILE,
  water: { width: WATER_W, height: WATER_H },
  tree: { width: TREE_W, height: TREE_H },
  rock: { width: ROCK_W, height: ROCK_H },
  house: { width: HOUSE_W, height: HOUSE_H },
} as const;
