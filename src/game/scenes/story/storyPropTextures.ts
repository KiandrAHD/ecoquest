import Phaser from "phaser";
import type { StoryPropKind } from "@/data/story-mode/regionMaps";
import type { StoryWorldPalette } from "./storyTextures";

/**
 * Procedural 2.5D world props for Story Mode.
 *
 * Every prop is drawn once into the Phaser texture cache per palette and then
 * reused as a plain Image, so a dense map costs no per-frame work beyond depth
 * sorting. Art direction matches `storyTextures.ts`: soft gradients, a top-left
 * light source, drop shadows and a foot anchor at the bottom-centre so depth
 * sorting and collision agree.
 *
 * `ponytail:` documented development placeholders; swap the drawing bodies for
 * commissioned art under the same texture keys.
 */

type Ctx = CanvasRenderingContext2D;

/** Props whose texture height extends above the tile row they occupy. */
export interface StoryPropTexture {
  key: string;
  width: number;
  height: number;
}

function rgb(color: number): { r: number; g: number; b: number } {
  return { r: (color >> 16) & 0xff, g: (color >> 8) & 0xff, b: color & 0xff };
}

function css(color: number, alpha = 1): string {
  const { r, g, b } = rgb(color);
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

function shade(color: number, amount: number): number {
  const { r, g, b } = rgb(color);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  return (clamp(r + (t - r) * p) << 16) | (clamp(g + (t - g) * p) << 8) | clamp(b + (t - b) * p);
}

function makeRandom(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function withTexture(scene: Phaser.Scene, key: string, width: number, height: number, draw: (ctx: Ctx) => void): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  draw(texture.getContext());
  texture.refresh();
}

function shadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number): void {
  const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, Math.max(rx, ry));
  grad.addColorStop(0, "rgba(20,40,26,0.38)");
  grad.addColorStop(1, "rgba(20,40,26,0)");
  ctx.fillStyle = grad;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(rx, ry));
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- individual props ------------------------------------------------------

const WOOD = 0x9a6a3a;
const WOOD_DARK = 0x6f4a25;
const STONE = 0x8f8a80;
const WHITE = 0xfffdf4;

function drawTreeLarge(ctx: Ctx, palette: StoryWorldPalette, variant: number): void {
  const w = 96;
  const h = 132;
  shadow(ctx, w / 2, h - 10, 34, 14);
  const trunk = ctx.createLinearGradient(w / 2 - 10, 0, w / 2 + 10, 0);
  trunk.addColorStop(0, css(shade(palette.wall, -0.34)));
  trunk.addColorStop(0.6, css(palette.wall));
  trunk.addColorStop(1, css(shade(palette.wall, 0.2)));
  ctx.fillStyle = trunk;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 10, h - 4);
  ctx.quadraticCurveTo(w / 2 - 7, h - 52, w / 2 - 5, h - 70);
  ctx.lineTo(w / 2 + 5, h - 70);
  ctx.quadraticCurveTo(w / 2 + 7, h - 52, w / 2 + 10, h - 4);
  ctx.closePath();
  ctx.fill();

  const base = variant % 2 === 0 ? palette.accent : shade(palette.accent, -0.1);
  const blobs: Array<[number, number, number]> = [
    [48, 58, 36],
    [24, 70, 25],
    [72, 70, 25],
    [36, 34, 27],
    [62, 40, 23],
    [48, 80, 21],
  ];
  ctx.fillStyle = css(shade(base, -0.36));
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y + 6, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = css(base);
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.93, 0, Math.PI * 2);
    ctx.fill();
  }
  const light = ctx.createRadialGradient(38, 32, 4, 38, 32, 48);
  light.addColorStop(0, css(shade(base, 0.3), 0.85));
  light.addColorStop(1, css(shade(base, 0.3), 0));
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, 110);

  const rand = makeRandom(410 + variant * 11);
  for (let i = 0; i < 30; i += 1) {
    ctx.fillStyle = css(rand() > 0.5 ? shade(base, 0.22) : shade(base, -0.28), 0.5);
    ctx.beginPath();
    ctx.arc(16 + rand() * 62, 22 + rand() * 64, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTreeSmall(ctx: Ctx, palette: StoryWorldPalette, variant: number): void {
  const w = 64;
  const h = 84;
  shadow(ctx, w / 2, h - 8, 20, 8);
  ctx.fillStyle = css(shade(palette.wall, -0.1));
  ctx.fillRect(w / 2 - 4, h - 30, 8, 28);
  const base = shade(palette.accent, variant % 2 === 0 ? 0.08 : -0.12);
  const blobs: Array<[number, number, number]> = [
    [32, 40, 22],
    [20, 46, 15],
    [44, 46, 15],
    [32, 26, 17],
  ];
  ctx.fillStyle = css(shade(base, -0.34));
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y + 4, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = css(base);
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }
  const light = ctx.createRadialGradient(26, 22, 3, 26, 22, 26);
  light.addColorStop(0, css(shade(base, 0.3), 0.8));
  light.addColorStop(1, css(shade(base, 0.3), 0));
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, 60);
}

function drawBush(ctx: Ctx, palette: StoryWorldPalette, variant: number): void {
  const w = 56;
  const h = 48;
  shadow(ctx, w / 2, h - 6, 20, 7);
  const base = shade(palette.accent, variant % 2 === 0 ? -0.08 : 0.1);
  const blobs: Array<[number, number, number]> = [
    [20, 30, 15],
    [36, 30, 15],
    [28, 22, 16],
  ];
  ctx.fillStyle = css(shade(base, -0.32));
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y + 3, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = css(base);
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  const rand = makeRandom(77 + variant);
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = css(shade(base, 0.3), 0.6);
    ctx.beginPath();
    ctx.arc(12 + rand() * 32, 16 + rand() * 22, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFlowers(ctx: Ctx, palette: StoryWorldPalette, variant: number, width: number): void {
  const h = 34;
  const rand = makeRandom(151 + variant);
  const petals = [0xffd98a, 0xf5a6b8, 0xfff0bf, 0xc6a8e0];
  for (let i = 0; i < 14; i += 1) {
    const x = 6 + rand() * (width * 0.9);
    const y = h - 6 - rand() * 16;
    ctx.strokeStyle = css(shade(palette.accent, -0.1), 0.8);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 6 + rand() * 4);
    ctx.stroke();
    ctx.fillStyle = css(petals[Math.floor(rand() * petals.length)], 0.95);
    ctx.beginPath();
    ctx.arc(x, y, 2.4 + rand() * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(0xfff6c8, 0.9);
    ctx.beginPath();
    ctx.arc(x, y, 1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGardenBed(ctx: Ctx, palette: StoryWorldPalette, variant: number, width: number): void {
  const h = 56;
  const soil = variant % 2 === 0 ? 0x7a5636 : 0x6b4b30;
  ctx.fillStyle = css(shade(WOOD, -0.1));
  ctx.fillRect(0, h - 30, width, 26);
  ctx.fillStyle = css(soil);
  ctx.fillRect(4, h - 26, width - 8, 18);
  // Sprouts in neat rows.
  const rows = 2;
  const perRow = Math.max(2, Math.floor(width / 22));
  for (let row = 0; row < rows; row += 1) {
    for (let i = 0; i < perRow; i += 1) {
      const x = 14 + i * ((width - 24) / Math.max(1, perRow - 1));
      const y = h - 20 + row * 9;
      ctx.strokeStyle = css(palette.accent, 0.95);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y + 3);
      ctx.lineTo(x, y - 5);
      ctx.stroke();
      ctx.fillStyle = css(shade(palette.accent, 0.18));
      ctx.beginPath();
      ctx.ellipse(x - 3, y - 5, 3.4, 2.2, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + 3, y - 6, 3.4, 2.2, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFence(ctx: Ctx, width: number, withGate: boolean): void {
  const h = 46;
  ctx.fillStyle = css(WOOD);
  ctx.fillRect(0, h - 22, width, 5);
  ctx.fillRect(0, h - 12, width, 5);
  const posts = Math.max(2, Math.round(width / 26));
  for (let i = 0; i < posts; i += 1) {
    const x = 3 + i * ((width - 10) / Math.max(1, posts - 1));
    ctx.fillStyle = css(WOOD_DARK);
    ctx.fillRect(x - 2.5, h - 28, 5, 24);
    ctx.fillStyle = css(shade(WOOD, 0.22));
    ctx.fillRect(x - 2.5, h - 28, 2, 24);
  }
  if (withGate) {
    ctx.fillStyle = css(shade(WOOD, 0.1));
    ctx.fillRect(width / 2 - 7, h - 34, 14, 30);
    ctx.fillStyle = css(WOOD_DARK);
    ctx.fillRect(width / 2 - 7, h - 34, 14, 3);
  }
}

function drawBench(ctx: Ctx, width: number): void {
  const h = 40;
  ctx.fillStyle = css(WOOD_DARK);
  ctx.fillRect(6, h - 14, 3, 10);
  ctx.fillRect(width - 9, h - 14, 3, 10);
  ctx.fillStyle = css(WOOD);
  ctx.fillRect(2, h - 22, width - 4, 6);
  ctx.fillRect(2, h - 30, width - 4, 4);
  ctx.fillStyle = css(shade(WOOD, 0.24));
  ctx.fillRect(2, h - 22, width - 4, 2);
}

function drawLamp(ctx: Ctx, palette: StoryWorldPalette): void {
  const w = 32;
  const h = 76;
  shadow(ctx, w / 2, h - 4, 8, 4);
  ctx.fillStyle = css(0x4a4038);
  ctx.fillRect(w / 2 - 2.5, 18, 5, h - 22);
  ctx.fillStyle = css(0x5c5048);
  ctx.fillRect(w / 2 - 5, h - 8, 10, 5);
  // Lantern head with a warm glow.
  const glow = ctx.createRadialGradient(w / 2, 16, 2, w / 2, 16, 20);
  glow.addColorStop(0, "rgba(255,236,170,0.85)");
  glow.addColorStop(1, "rgba(255,236,170,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, 36);
  ctx.fillStyle = css(shade(palette.wall, -0.1));
  ctx.beginPath();
  ctx.moveTo(w / 2 - 8, 18);
  ctx.lineTo(w / 2 + 8, 18);
  ctx.lineTo(w / 2 + 5, 4);
  ctx.lineTo(w / 2 - 5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,240,190,0.95)";
  ctx.fillRect(w / 2 - 4, 7, 8, 9);
}

function drawSign(ctx: Ctx): void {
  const w = 40;
  const h = 48;
  shadow(ctx, w / 2, h - 4, 7, 3);
  ctx.fillStyle = css(WOOD_DARK);
  ctx.fillRect(w / 2 - 2, 12, 4, h - 14);
  ctx.fillStyle = css(WOOD);
  ctx.fillRect(4, 6, w - 8, 18);
  ctx.fillStyle = css(WHITE, 0.85);
  ctx.fillRect(8, 10, w - 16, 3);
  ctx.fillRect(8, 16, w - 22, 3);
}

function drawBoard(ctx: Ctx, palette: StoryWorldPalette, width: number): void {
  const h = 56;
  shadow(ctx, width / 2, h - 4, width * 0.34, 5);
  ctx.fillStyle = css(WOOD_DARK);
  ctx.fillRect(6, 24, 4, h - 26);
  ctx.fillRect(width - 10, 24, 4, h - 26);
  ctx.fillStyle = css(WOOD);
  ctx.fillRect(2, 8, width - 4, 26);
  ctx.fillStyle = css(shade(WHITE, -0.04));
  ctx.fillRect(7, 12, width - 14, 18);
  ctx.fillStyle = css(palette.accent, 0.75);
  ctx.fillRect(10, 15, width - 26, 2);
  ctx.fillRect(10, 20, width - 32, 2);
  ctx.fillRect(10, 25, width - 20, 2);
}

function drawCrate(ctx: Ctx): void {
  const w = 34;
  const h = 40;
  shadow(ctx, w / 2, h - 4, 11, 4);
  const grad = ctx.createLinearGradient(0, 10, 0, h - 4);
  grad.addColorStop(0, css(shade(WOOD, 0.2)));
  grad.addColorStop(1, css(shade(WOOD, -0.12)));
  ctx.fillStyle = grad;
  ctx.fillRect(4, 10, w - 8, h - 14);
  ctx.strokeStyle = css(WOOD_DARK);
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 10, w - 8, h - 14);
  ctx.beginPath();
  ctx.moveTo(4, 10);
  ctx.lineTo(w - 4, h - 4);
  ctx.moveTo(w - 4, 10);
  ctx.lineTo(4, h - 4);
  ctx.stroke();
}

function drawBarrel(ctx: Ctx): void {
  const w = 30;
  const h = 42;
  shadow(ctx, w / 2, h - 4, 10, 4);
  const grad = ctx.createLinearGradient(6, 0, w - 6, 0);
  grad.addColorStop(0, css(shade(WOOD, -0.24)));
  grad.addColorStop(0.5, css(shade(WOOD, 0.14)));
  grad.addColorStop(1, css(shade(WOOD, -0.24)));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(6, 10);
  ctx.quadraticCurveTo(2, h / 2, 6, h - 4);
  ctx.lineTo(w - 6, h - 4);
  ctx.quadraticCurveTo(w - 2, h / 2, w - 6, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(70,52,34,0.75)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(4, 18);
  ctx.lineTo(w - 4, 18);
  ctx.moveTo(4, h - 12);
  ctx.lineTo(w - 4, h - 12);
  ctx.stroke();
  ctx.fillStyle = css(shade(WOOD, 0.24));
  ctx.beginPath();
  ctx.ellipse(w / 2, 10, w / 2 - 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawStall(ctx: Ctx, palette: StoryWorldPalette, width: number, variant: number): void {
  const h = 92;
  const awning = variant % 2 === 0 ? 0xd9534f : palette.accent;
  shadow(ctx, width / 2, h - 5, width * 0.42, 7);
  // Counter.
  ctx.fillStyle = css(WOOD);
  ctx.fillRect(6, h - 34, width - 12, 28);
  ctx.fillStyle = css(shade(WOOD, -0.22));
  ctx.fillRect(6, h - 34, width - 12, 4);
  // Posts.
  ctx.fillStyle = css(WOOD_DARK);
  ctx.fillRect(6, 22, 4, h - 36);
  ctx.fillRect(width - 10, 22, 4, h - 36);
  // Striped awning.
  const stripes = 5;
  const step = (width - 8) / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? css(awning) : css(WHITE, 0.92);
    ctx.beginPath();
    ctx.moveTo(4 + i * step, 12);
    ctx.lineTo(4 + (i + 1) * step, 12);
    ctx.lineTo(2 + (i + 1) * step, 30);
    ctx.lineTo(2 + i * step, 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = css(shade(awning, -0.3), 0.4);
  ctx.fillRect(2, 28, width - 4, 3);
  // Goods on the counter.
  const goods = [0xe6a33e, 0x7bb661, 0xd9534f, 0xf0c86a];
  const rand = makeRandom(519 + variant);
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = css(goods[Math.floor(rand() * goods.length)]);
    ctx.beginPath();
    ctx.arc(14 + rand() * (width - 30), h - 26, 3 + rand() * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWell(ctx: Ctx, palette: StoryWorldPalette, width: number): void {
  const h = 74;
  shadow(ctx, width / 2, h - 6, width * 0.36, 6);
  // Stone ring.
  ctx.fillStyle = css(STONE);
  ctx.beginPath();
  ctx.ellipse(width / 2, h - 18, width * 0.34, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(shade(STONE, -0.35));
  ctx.beginPath();
  ctx.ellipse(width / 2, h - 18, width * 0.24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(0x3f5866, 0.9);
  ctx.beginPath();
  ctx.ellipse(width / 2, h - 18, width * 0.2, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Posts + roof.
  ctx.fillStyle = css(WOOD_DARK);
  ctx.fillRect(10, 18, 4, h - 34);
  ctx.fillRect(width - 14, 18, 4, h - 34);
  ctx.fillStyle = css(shade(palette.wall, -0.1));
  ctx.beginPath();
  ctx.moveTo(2, 22);
  ctx.lineTo(width / 2, 6);
  ctx.lineTo(width - 2, 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(0x4a4038, 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2, 20);
  ctx.lineTo(width / 2, h - 34);
  ctx.stroke();
}

function drawHouseSmall(ctx: Ctx, variant: number): void {
  const w = 104;
  const h = 116;
  const wallColor = variant % 2 === 0 ? 0xf0e0c0 : variant % 3 === 0 ? 0xe4d0ae : 0xf4e8cf;
  const roofColor = variant % 3 === 0 ? 0xb5543f : variant % 3 === 1 ? 0x8f4a3a : 0x4f7f5a;
  shadow(ctx, w / 2, h - 8, 38, 12);
  // Walls.
  const wallGrad = ctx.createLinearGradient(0, 52, 0, h - 8);
  wallGrad.addColorStop(0, css(shade(wallColor, 0.1)));
  wallGrad.addColorStop(1, css(shade(wallColor, -0.18)));
  ctx.fillStyle = wallGrad;
  ctx.fillRect(16, 56, w - 32, h - 66);
  // Roof with ridge highlight and eave shadow.
  const roofGrad = ctx.createLinearGradient(0, 14, 0, 60);
  roofGrad.addColorStop(0, css(shade(roofColor, 0.24)));
  roofGrad.addColorStop(1, css(shade(roofColor, -0.26)));
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(6, 58);
  ctx.lineTo(w / 2, 12);
  ctx.lineTo(w - 6, 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(shade(roofColor, -0.4), 0.45);
  ctx.fillRect(6, 56, w - 12, 4);
  // Door and window.
  ctx.fillStyle = css(WOOD_DARK);
  ctx.fillRect(w / 2 - 11, h - 40, 22, 32);
  ctx.fillStyle = css(0xffe9a8, 0.95);
  ctx.fillRect(30, 70, 18, 16);
  ctx.fillRect(w - 48, 70, 18, 16);
  ctx.strokeStyle = css(WOOD_DARK, 0.85);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(30, 70, 18, 16);
  ctx.strokeRect(w - 48, 70, 18, 16);
}

function drawHedge(ctx: Ctx, palette: StoryWorldPalette, width: number): void {
  const h = 46;
  shadow(ctx, width / 2, h - 5, width * 0.46, 5);
  ctx.fillStyle = css(shade(palette.accent, -0.3));
  ctx.beginPath();
  ctx.roundRect(1, 16, width - 2, h - 22, 10);
  ctx.fill();
  ctx.fillStyle = css(palette.accent);
  ctx.beginPath();
  ctx.roundRect(1, 12, width - 2, h - 24, 10);
  ctx.fill();
}

function drawRockCluster(ctx: Ctx, palette: StoryWorldPalette, width: number): void {
  const h = 46;
  shadow(ctx, width / 2, h - 5, width * 0.4, 6);
  const stones: Array<[number, number, number]> = [
    [width * 0.34, h - 12, 13],
    [width * 0.6, h - 14, 16],
    [width * 0.48, h - 24, 10],
  ];
  for (const [x, y, r] of stones) {
    const grad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    grad.addColorStop(0, css(shade(STONE, 0.24)));
    grad.addColorStop(0.6, css(STONE));
    grad.addColorStop(1, css(shade(STONE, -0.3)));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(palette.accent, 0.35);
    ctx.beginPath();
    ctx.ellipse(x - r * 0.2, y - r * 0.4, r * 0.4, r * 0.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSolarPanel(ctx: Ctx, width: number): void {
  const h = 74;
  shadow(ctx, width / 2, h - 5, width * 0.4, 6);
  ctx.fillStyle = css(0x6c7176);
  ctx.fillRect(width * 0.24, 34, 5, h - 38);
  ctx.fillRect(width * 0.72, 34, 5, h - 38);
  const grad = ctx.createLinearGradient(0, 6, width, 40);
  grad.addColorStop(0, "#2a6ea8");
  grad.addColorStop(1, "#173f66");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(6, 38);
  ctx.lineTo(18, 8);
  ctx.lineTo(width - 12, 8);
  ctx.lineTo(width - 2, 38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(160,210,240,0.55)";
  ctx.lineWidth = 1.2;
  for (let i = 1; i < 4; i += 1) {
    const x = 6 + ((width - 8) / 4) * i;
    ctx.beginPath();
    ctx.moveTo(x, 38);
    ctx.lineTo(x + 10, 8);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(12, 24);
  ctx.lineTo(width - 5, 24);
  ctx.stroke();
}

// --- environmental landmarks ----------------------------------------------

/** River silt/sediment mound with a wet glint (Endapan Lumpur). */
function drawSiltMound(ctx: Ctx, width: number): void {
  const h = 48;
  shadow(ctx, width / 2, h - 6, width * 0.4, 7);
  const grad = ctx.createLinearGradient(0, 8, 0, h);
  grad.addColorStop(0, css(0x8c7350));
  grad.addColorStop(0.55, css(0x6b5638));
  grad.addColorStop(1, css(0x4d3e28));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(4, h - 6);
  ctx.quadraticCurveTo(width * 0.16, 16, width * 0.5, 12);
  ctx.quadraticCurveTo(width * 0.84, 16, width - 4, h - 6);
  ctx.closePath();
  ctx.fill();
  // Organic debris trapped in the sediment.
  const rand = makeRandom(613);
  for (let i = 0; i < 16; i += 1) {
    const x = 8 + rand() * (width - 16);
    const y = 20 + rand() * (h - 30);
    ctx.fillStyle = css(rand() > 0.5 ? 0x9c8a5e : 0x3d3122, 0.6);
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + rand() * 2.4, 1.2 + rand() * 1.4, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Standing water sheen.
  ctx.fillStyle = "rgba(120,180,200,0.35)";
  ctx.beginPath();
  ctx.ellipse(width * 0.62, h - 14, width * 0.16, 4, -0.15, 0, Math.PI * 2);
  ctx.fill();
}

/** Mossy algae mat on a river rock (Lumut Air). */
function drawAlgaePatch(ctx: Ctx, width: number): void {
  const h = 40;
  shadow(ctx, width / 2, h - 5, width * 0.34, 5);
  ctx.fillStyle = css(0x6f6b60);
  ctx.beginPath();
  ctx.ellipse(width / 2, h - 12, width * 0.4, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  const rand = makeRandom(277);
  for (let i = 0; i < 26; i += 1) {
    const x = width * 0.2 + rand() * width * 0.6;
    const y = h - 22 + rand() * 16;
    ctx.fillStyle = css(rand() > 0.4 ? 0x5aa04a : 0x3d7c3a, 0.92);
    ctx.beginPath();
    ctx.ellipse(x, y, 3 + rand() * 4, 2 + rand() * 2.4, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(190,230,170,0.55)";
  ctx.beginPath();
  ctx.ellipse(width * 0.42, h - 20, width * 0.12, 3, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

/** Foam raft on the water surface (Busa Sungai). */
function drawRiverFoam(ctx: Ctx, width: number): void {
  const h = 38;
  const rand = makeRandom(881);
  for (let i = 0; i < 24; i += 1) {
    const x = 6 + rand() * (width - 12);
    const y = 10 + rand() * (h - 20);
    const r = 2.5 + rand() * 5;
    ctx.fillStyle = `rgba(255,255,255,${0.5 + rand() * 0.4})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(180,210,220,0.35)";
  ctx.beginPath();
  ctx.ellipse(width / 2, h - 8, width * 0.42, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Weathered waystone carrying the old brass compass (Kompas Tua). */
function drawCompassStone(ctx: Ctx): void {
  const w = 56;
  const h = 56;
  shadow(ctx, w / 2, h - 5, 16, 6);
  const grad = ctx.createLinearGradient(8, 0, w - 8, h);
  grad.addColorStop(0, css(shade(STONE, 0.28)));
  grad.addColorStop(1, css(shade(STONE, -0.32)));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(10, h - 4);
  ctx.lineTo(14, 16);
  ctx.lineTo(w / 2, 6);
  ctx.lineTo(w - 14, 16);
  ctx.lineTo(w - 10, h - 4);
  ctx.closePath();
  ctx.fill();
  // Brass compass ring.
  ctx.fillStyle = css(0xc9a54a);
  ctx.beginPath();
  ctx.arc(w / 2, 26, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(0xf3e6b8);
  ctx.beginPath();
  ctx.arc(w / 2, 26, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = css(0x8a6a2a);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(w / 2, 20);
  ctx.lineTo(w / 2 + 4, 30);
  ctx.lineTo(w / 2, 28);
  ctx.lineTo(w / 2 - 4, 30);
  ctx.closePath();
  ctx.stroke();
}

/**
 * Diseased tree: same silhouette family as `tree-large` but sparse, yellowed,
 * bark-scarred and leaning — instantly distinguishable from healthy canopy.
 */
function drawSickTree(ctx: Ctx, palette: StoryWorldPalette): void {
  const w = 96;
  const h = 132;
  shadow(ctx, w / 2, h - 12, 26, 11);
  const trunk = ctx.createLinearGradient(w / 2 - 9, 0, w / 2 + 9, 0);
  trunk.addColorStop(0, css(shade(palette.wall, -0.5)));
  trunk.addColorStop(0.6, css(shade(palette.wall, -0.22)));
  trunk.addColorStop(1, css(shade(palette.wall, -0.55)));
  ctx.fillStyle = trunk;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 11, h - 6);
  ctx.quadraticCurveTo(w / 2 - 6, h - 54, w / 2 - 2, h - 74);
  ctx.lineTo(w / 2 + 8, h - 74);
  ctx.quadraticCurveTo(w / 2 + 5, h - 52, w / 2 + 11, h - 6);
  ctx.closePath();
  ctx.fill();
  // Bare branches reaching out.
  ctx.strokeStyle = css(shade(palette.wall, -0.3));
  ctx.lineWidth = 4;
  for (const [x1, y1, x2, y2] of [
    [w / 2, h - 70, w / 2 - 30, 34],
    [w / 2, h - 78, w / 2 + 28, 26],
    [w / 2 + 2, h - 86, w / 2 - 10, 18],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  // Sparse, sickly canopy: dull ochre clusters with visible gaps.
  const blobs: Array<[number, number, number]> = [
    [30, 40, 17],
    [64, 34, 14],
    [48, 24, 12],
    [22, 56, 11],
  ];
  ctx.fillStyle = css(0xa89248, 0.85);
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = css(0x8c7434, 0.75);
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x + 3, y + 4, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bark scars and termite dust.
  const rand = makeRandom(523);
  for (let i = 0; i < 10; i += 1) {
    ctx.strokeStyle = css(0x3a2b1c, 0.6);
    ctx.lineWidth = 1.4;
    const x = w / 2 - 8 + rand() * 16;
    const y = h - 66 + rand() * 52;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2 + rand() * 4, y + 5);
    ctx.stroke();
  }
}

/** Field notebook left on a stump (Buku Catatan Hutan). */
function drawLogbook(ctx: Ctx): void {
  const w = 40;
  const h = 40;
  shadow(ctx, w / 2, h - 4, 12, 4);
  // Stump.
  ctx.fillStyle = css(0x6f4a25);
  ctx.beginPath();
  ctx.ellipse(w / 2, h - 10, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(0xa3784a);
  ctx.fillRect(w / 2 - 14, h - 10, 28, 6);
  // Notebook with visible pages.
  ctx.fillStyle = css(0xd9c9a0);
  ctx.fillRect(10, 8, 18, 14);
  ctx.fillStyle = css(0x8a5c33);
  ctx.fillRect(8, 6, 18, 14);
  ctx.fillStyle = css(0xfffdf4, 0.9);
  ctx.fillRect(11, 9, 12, 8);
  ctx.strokeStyle = css(0xb08a4a, 0.8);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(12, 12);
  ctx.lineTo(22, 12);
  ctx.moveTo(12, 15);
  ctx.lineTo(19, 15);
  ctx.stroke();
}

/** Fallen log (habitat corridor blockage clue). */
function drawFallenLog(ctx: Ctx, width: number): void {
  const h = 44;
  shadow(ctx, width / 2, h - 6, width * 0.44, 7);
  const grad = ctx.createLinearGradient(0, h - 24, 0, h - 6);
  grad.addColorStop(0, css(shade(WOOD, 0.16)));
  grad.addColorStop(1, css(shade(WOOD, -0.3)));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(4, h - 26, width - 8, 18, 9);
  ctx.fill();
  // Growth rings on the cut end.
  ctx.fillStyle = css(0xd0b18a);
  ctx.beginPath();
  ctx.ellipse(10, h - 17, 5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = css(0x9a7c56);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(10, h - 17, 2.6, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Moss on top.
  ctx.fillStyle = css(0x5aa04a, 0.75);
  ctx.beginPath();
  ctx.ellipse(width * 0.6, h - 26, width * 0.2, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFern(ctx: Ctx, palette: StoryWorldPalette, variant: number): void {
  const w = 48;
  const h = 44;
  const rand = makeRandom(311 + variant * 7);
  const base = shade(palette.accent, -0.12);
  for (let i = 0; i < 7; i += 1) {
    const angle = -Math.PI / 2 + (i - 3) * 0.32 + (rand() - 0.5) * 0.1;
    const len = 16 + rand() * 10;
    ctx.strokeStyle = css(base, 0.95);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, h - 6);
    ctx.lineTo(w / 2 + Math.cos(angle) * len, h - 6 + Math.sin(angle) * len);
    ctx.stroke();
    ctx.fillStyle = css(shade(base, 0.16), 0.9);
    for (let k = 1; k <= 4; k += 1) {
      const t = k / 5;
      const x = w / 2 + Math.cos(angle) * len * t;
      const y = h - 6 + Math.sin(angle) * len * t;
      ctx.beginPath();
      ctx.ellipse(x - 2, y, 2.6, 1.6, angle, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + 2, y, 2.6, 1.6, angle, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawMushrooms(ctx: Ctx, variant: number): void {
  const w = 40;
  const h = 30;
  const rand = makeRandom(419 + variant);
  for (let i = 0; i < 4; i += 1) {
    const x = 8 + rand() * (w - 16);
    const y = h - 6 - rand() * 4;
    const r = 3 + rand() * 3;
    ctx.fillStyle = css(0xf2e6d0, 0.95);
    ctx.fillRect(x - 1, y - r, 2, r);
    ctx.fillStyle = css(rand() > 0.5 ? 0xc4573f : 0xd99a6a, 0.95);
    ctx.beginPath();
    ctx.ellipse(x, y - r, r, r * 0.7, 0, Math.PI, 0);
    ctx.fill();
  }
}

function drawRoots(ctx: Ctx, palette: StoryWorldPalette): void {
  ctx.strokeStyle = css(shade(palette.wall, -0.1), 0.9);
  ctx.lineWidth = 2.6;
  for (const [x1, y1, x2, y2] of [
    [6, 22, 26, 10],
    [14, 26, 40, 8],
    [30, 24, 58, 12],
    [22, 20, 48, 20],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, y1 - 8, x2, y2);
    ctx.stroke();
  }
}

/** Soft canopy shade oval; ground depth only, never occludes actors. */
function drawCanopyShadow(ctx: Ctx, width: number): void {
  const h = 48;
  const grad = ctx.createRadialGradient(width / 2, h / 2, 2, width / 2, h / 2, width / 2);
  grad.addColorStop(0, "rgba(30,60,38,0.30)");
  grad.addColorStop(1, "rgba(30,60,38,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(width / 2, h / 2, width / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Wooden arch gate that clearly marks a region boundary. */
function drawArchGate(ctx: Ctx, palette: StoryWorldPalette, width: number): void {
  const h = 118;
  shadow(ctx, width / 2, h - 6, width * 0.4, 8);
  const postW = 12;
  for (const x of [8, width - 8 - postW]) {
    const grad = ctx.createLinearGradient(x, 0, x + postW, 0);
    grad.addColorStop(0, css(shade(WOOD, -0.35)));
    grad.addColorStop(0.6, css(WOOD));
    grad.addColorStop(1, css(shade(WOOD, -0.4)));
    ctx.fillStyle = grad;
    ctx.fillRect(x, 16, postW, h - 22);
  }
  // Lintel.
  ctx.fillStyle = css(WOOD_DARK);
  ctx.fillRect(2, 10, width - 4, 14);
  ctx.fillStyle = css(shade(WOOD, 0.18));
  ctx.fillRect(2, 10, width - 4, 4);
  // Hanging lanterns.
  for (const x of [width * 0.3, width * 0.7]) {
    ctx.strokeStyle = css(0x3a2b1c);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, 34);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x, 40, 1, x, 40, 16);
    glow.addColorStop(0, "rgba(255,232,160,0.9)");
    glow.addColorStop(1, "rgba(255,232,160,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 16, 24, 32, 32);
    ctx.fillStyle = css(0xfff0c0, 0.95);
    ctx.beginPath();
    ctx.arc(x, 40, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ribbon banner in the region accent colour.
  ctx.fillStyle = css(palette.accent, 0.9);
  ctx.beginPath();
  ctx.moveTo(width / 2 - 16, 26);
  ctx.lineTo(width / 2 + 16, 26);
  ctx.lineTo(width / 2 + 12, 52);
  ctx.lineTo(width / 2, 46);
  ctx.lineTo(width / 2 - 12, 52);
  ctx.closePath();
  ctx.fill();
}

// --- registry --------------------------------------------------------------

/** Default texture size per prop kind at 1x (tile = 32px). */
const SPECS: Record<StoryPropKind, { width: number; height: number }> = {
  "tree-large": { width: 96, height: 132 },
  "tree-small": { width: 64, height: 84 },
  bush: { width: 56, height: 48 },
  flowers: { width: 64, height: 34 },
  "garden-bed": { width: 96, height: 56 },
  fence: { width: 96, height: 46 },
  gate: { width: 48, height: 46 },
  bench: { width: 64, height: 40 },
  lamp: { width: 32, height: 76 },
  sign: { width: 40, height: 48 },
  board: { width: 72, height: 56 },
  crate: { width: 34, height: 40 },
  barrel: { width: 30, height: 42 },
  stall: { width: 96, height: 92 },
  well: { width: 76, height: 74 },
  "house-small": { width: 104, height: 116 },
  barn: { width: 136, height: 128 },
  hedge: { width: 96, height: 46 },
  "rock-cluster": { width: 64, height: 46 },
  "solar-panel": { width: 128, height: 74 },
  "silt-mound": { width: 96, height: 48 },
  "algae-patch": { width: 72, height: 40 },
  "river-foam": { width: 80, height: 38 },
  "compass-stone": { width: 56, height: 56 },
  "sick-tree": { width: 96, height: 132 },
  logbook: { width: 40, height: 40 },
  "fallen-log": { width: 104, height: 44 },
  fern: { width: 48, height: 44 },
  mushrooms: { width: 40, height: 30 },
  roots: { width: 64, height: 30 },
  "canopy-shadow": { width: 128, height: 48 },
  "arch-gate": { width: 128, height: 118 },
};

/** Kinds whose width scales with the prop's declared tile span. */
const SCALED_WIDTH: ReadonlySet<StoryPropKind> = new Set<StoryPropKind>([
  "fence",
  "hedge",
  "flowers",
  "garden-bed",
  "board",
  "well",
  "stall",
  "house-small",
  "solar-panel",
  "silt-mound",
  "fallen-log",
  "arch-gate",
  "canopy-shadow",
]);

export function storyPropTextureKey(kind: StoryPropKind, signature: string, variant = 0): string {
  return `story-prop-${kind}-${variant % 3}-${signature}`;
}

/**
 * Ensures every prop texture for this palette exists and returns the keys.
 * `signature` must come from `storyTextureSignature` so two palettes never
 * share stale art.
 */
export function ensureStoryPropTextures(
  scene: Phaser.Scene,
  palette: StoryWorldPalette,
  signature: string,
): Record<StoryPropKind, string> {
  const result = {} as Record<StoryPropKind, string>;
  const kinds = Object.keys(SPECS) as StoryPropKind[];
  for (const kind of kinds) {
    const spec = SPECS[kind];
    result[kind] = storyPropTextureKey(kind, signature);
    withTexture(scene, result[kind], spec.width, spec.height, (ctx) => {
      const width = spec.width;
      switch (kind) {
        case "tree-large":
          drawTreeLarge(ctx, palette, 0);
          break;
        case "tree-small":
          drawTreeSmall(ctx, palette, 0);
          break;
        case "bush":
          drawBush(ctx, palette, 0);
          break;
        case "flowers":
          drawFlowers(ctx, palette, 0, width);
          break;
        case "garden-bed":
          drawGardenBed(ctx, palette, 0, width);
          break;
        case "fence":
          drawFence(ctx, width, false);
          break;
        case "gate":
          drawFence(ctx, width, true);
          break;
        case "bench":
          drawBench(ctx, width);
          break;
        case "lamp":
          drawLamp(ctx, palette);
          break;
        case "sign":
          drawSign(ctx);
          break;
        case "board":
          drawBoard(ctx, palette, width);
          break;
        case "crate":
          drawCrate(ctx);
          break;
        case "barrel":
          drawBarrel(ctx);
          break;
        case "stall":
          drawStall(ctx, palette, width, 0);
          break;
        case "well":
          drawWell(ctx, palette, width);
          break;
        case "house-small":
          drawHouseSmall(ctx, 0);
          break;
        case "barn":
          drawHouseSmall(ctx, 1);
          break;
        case "hedge":
          drawHedge(ctx, palette, width);
          break;
        case "rock-cluster":
          drawRockCluster(ctx, palette, width);
          break;
        case "solar-panel":
          drawSolarPanel(ctx, width);
          break;
        case "silt-mound":
          drawSiltMound(ctx, width);
          break;
        case "algae-patch":
          drawAlgaePatch(ctx, width);
          break;
        case "river-foam":
          drawRiverFoam(ctx, width);
          break;
        case "compass-stone":
          drawCompassStone(ctx);
          break;
        case "sick-tree":
          drawSickTree(ctx, palette);
          break;
        case "logbook":
          drawLogbook(ctx);
          break;
        case "fallen-log":
          drawFallenLog(ctx, width);
          break;
        case "fern":
          drawFern(ctx, palette, 0);
          break;
        case "mushrooms":
          drawMushrooms(ctx, 0);
          break;
        case "roots":
          drawRoots(ctx, palette);
          break;
        case "canopy-shadow":
          drawCanopyShadow(ctx, width);
          break;
        case "arch-gate":
          drawArchGate(ctx, palette, width);
          break;
        default:
          break;
      }
    });
    // Variants reuse the base drawing with a different seed / palette shift.
    for (let variant = 1; variant < 3; variant += 1) {
      const key = storyPropTextureKey(kind, signature, variant);
      withTexture(scene, key, spec.width, spec.height, (ctx) => {
        const width = spec.width;
        switch (kind) {
          case "tree-large":
            drawTreeLarge(ctx, palette, variant);
            break;
          case "tree-small":
            drawTreeSmall(ctx, palette, variant);
            break;
          case "bush":
            drawBush(ctx, palette, variant);
            break;
          case "flowers":
            drawFlowers(ctx, palette, variant, width);
            break;
          case "garden-bed":
            drawGardenBed(ctx, palette, variant, width);
            break;
          case "stall":
            drawStall(ctx, palette, width, variant);
            break;
          case "house-small":
            drawHouseSmall(ctx, variant);
            break;
          case "rock-cluster":
            drawRockCluster(ctx, palette, width);
            break;
          case "fern":
            drawFern(ctx, palette, variant);
            break;
          case "mushrooms":
            drawMushrooms(ctx, variant);
            break;
          default:
            // Kinds without meaningful variants keep a single look.
            break;
        }
      });
    }
  }
  return result;
}

/** True when this prop kind's texture width should scale with its tile span. */
export function propScalesWithSpan(kind: StoryPropKind): boolean {
  return SCALED_WIDTH.has(kind);
}

/** Default texture size for a prop kind (before span scaling). */
export function storyPropTextureSize(kind: StoryPropKind): { width: number; height: number } {
  return SPECS[kind];
}
