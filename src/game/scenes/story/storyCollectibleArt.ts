import type Phaser from "phaser";
import { ISO_COLORS, isoDiamond, isoShadow, poly } from "@/game/art/iso";
import type { StoryCollectibleVisualKind } from "@/data/story-mode/collectibleVisuals";

/**
 * Physical collectible models. Every model is drawn around a ground foot point
 * `(x, y)` exactly like the prop painter, so depth sorting matches the anchor.
 * Nothing here is gameplay: the domain still validates the pickup.
 */
export function drawStoryCollectible(
  g: Phaser.GameObjects.Graphics,
  kind: StoryCollectibleVisualKind,
  x: number,
  y: number,
  scale = 1,
): void {
  const s = scale;
  switch (kind) {
    case "notice": {
      // Wooden board remains; the paper is what the player takes.
      isoShadow(g, x, y + 2, 14 * s, 5 * s, 0.18);
      g.fillStyle(ISO_COLORS.woodDark, 1);
      g.fillRect(x - 11 * s, y - 30 * s, 3 * s, 30 * s);
      g.fillRect(x + 8 * s, y - 30 * s, 3 * s, 30 * s);
      poly(g, [
        [x - 15 * s, y - 30 * s],
        [x, y - 26 * s],
        [x + 15 * s, y - 30 * s],
        [x + 15 * s, y - 46 * s],
        [x, y - 42 * s],
        [x - 15 * s, y - 46 * s],
      ], ISO_COLORS.woodLight);
      // Pinned papers (the collectible).
      g.fillStyle(ISO_COLORS.cream, 1);
      g.fillRect(x - 10 * s, y - 42 * s, 9 * s, 11 * s);
      g.fillStyle(ISO_COLORS.paper, 1);
      g.fillRect(x + 1 * s, y - 41 * s, 8 * s, 10 * s);
      g.fillStyle(ISO_COLORS.danger, 1);
      g.fillCircle(x - 5.5 * s, y - 41 * s, 1.2 * s);
      g.fillCircle(x + 5 * s, y - 40 * s, 1.2 * s);
      g.fillStyle(ISO_COLORS.ink, 0.5);
      for (let i = 0; i < 3; i += 1) g.fillRect(x - 9 * s, y - 39 * s + i * 3 * s, 7 * s, 0.8 * s);
      break;
    }
    case "compass": {
      isoShadow(g, x, y + 1, 9 * s, 3.5 * s, 0.18);
      g.fillStyle(ISO_COLORS.goldDark, 1);
      g.fillCircle(x, y - 7 * s, 8 * s);
      g.fillStyle(ISO_COLORS.gold, 1);
      g.fillCircle(x - 0.5 * s, y - 8 * s, 6.4 * s);
      g.fillStyle(ISO_COLORS.cream, 1);
      g.fillCircle(x - 0.5 * s, y - 8 * s, 4.6 * s);
      g.fillStyle(ISO_COLORS.danger, 1);
      g.fillTriangle(x - 0.5 * s, y - 12 * s, x + 1.4 * s, y - 8 * s, x - 2.4 * s, y - 8 * s);
      g.fillStyle(ISO_COLORS.ink, 1);
      g.fillTriangle(x - 0.5 * s, y - 4 * s, x + 1.4 * s, y - 8 * s, x - 2.4 * s, y - 8 * s);
      g.lineStyle(1, ISO_COLORS.goldDark, 1);
      g.strokeCircle(x - 0.5 * s, y - 8 * s, 6.4 * s);
      break;
    }
    case "moss": {
      isoShadow(g, x, y + 1, 12 * s, 4 * s, 0.16);
      g.fillStyle(ISO_COLORS.rockDark, 1);
      g.fillEllipse(x, y - 5 * s, 22 * s, 12 * s);
      g.fillStyle(0x6f9c4a, 1);
      g.fillEllipse(x - 1 * s, y - 7 * s, 17 * s, 9 * s);
      g.fillStyle(0x9bc46a, 0.95);
      g.fillCircle(x - 6 * s, y - 8 * s, 2.4 * s);
      g.fillCircle(x + 2 * s, y - 10 * s, 2 * s);
      g.fillCircle(x + 6 * s, y - 6 * s, 1.8 * s);
      g.fillStyle(ISO_COLORS.waterLight, 0.8);
      g.fillCircle(x - 3 * s, y - 4 * s, 1.1 * s);
      break;
    }
    case "well-memory": {
      isoShadow(g, x, y + 1, 11 * s, 4 * s, 0.16);
      g.fillStyle(ISO_COLORS.rockDark, 1);
      isoDiamond(g, x, y, 12 * s, 6 * s, ISO_COLORS.rockDark);
      g.fillStyle(ISO_COLORS.cream, 1);
      g.fillRoundedRect(x - 7 * s, y - 12 * s, 14 * s, 9 * s, 2 * s);
      g.fillStyle(0xbfe0ff, 0.9);
      g.fillCircle(x, y - 7.5 * s, 2.2 * s);
      g.fillStyle(ISO_COLORS.ink, 0.4);
      g.fillRect(x - 5 * s, y - 10 * s, 10 * s, 0.8 * s);
      break;
    }
    case "logbook": {
      isoShadow(g, x, y + 1, 11 * s, 4 * s, 0.16);
      g.fillStyle(0x6b4320, 1);
      g.fillRoundedRect(x - 9 * s, y - 8 * s, 18 * s, 8 * s, 2 * s);
      g.fillStyle(ISO_COLORS.cream, 1);
      g.fillRoundedRect(x - 7 * s, y - 12 * s, 14 * s, 9 * s, 1.5 * s);
      g.fillStyle(0x8a5a2f, 1);
      g.fillRect(x - 1 * s, y - 12 * s, 2 * s, 9 * s);
      g.fillStyle(ISO_COLORS.ecoGreen, 1);
      g.fillCircle(x + 4 * s, y - 8 * s, 1.2 * s);
      break;
    }
    case "river-gauge": {
      isoShadow(g, x, y + 1, 10 * s, 4 * s, 0.16);
      g.fillStyle(0x5c6b72, 1);
      g.fillRect(x - 2 * s, y - 34 * s, 4 * s, 34 * s);
      g.fillStyle(ISO_COLORS.paper, 1);
      g.fillRoundedRect(x - 6 * s, y - 30 * s, 12 * s, 14 * s, 2 * s);
      g.fillStyle(0x4f8fb0, 1);
      for (let i = 0; i < 4; i += 1) g.fillRect(x - 4 * s, y - 28 * s + i * 3 * s, 8 * s, 1 * s);
      g.fillStyle(ISO_COLORS.waterMid, 0.78);
      g.fillEllipse(x, y - 1 * s, 18 * s, 4 * s);
      break;
    }
    case "seed": {
      isoShadow(g, x, y + 1, 11 * s, 4 * s, 0.16);
      g.fillStyle(0xb98a4a, 1);
      g.fillRoundedRect(x - 8 * s, y - 12 * s, 16 * s, 12 * s, 3 * s);
      g.fillStyle(ISO_COLORS.cream, 1);
      g.fillRect(x - 6 * s, y - 10 * s, 12 * s, 4 * s);
      g.fillStyle(ISO_COLORS.ecoGreen, 1);
      g.fillCircle(x, y - 13 * s, 3 * s);
      g.fillStyle(ISO_COLORS.leafMid, 1);
      g.fillEllipse(x + 3 * s, y - 16 * s, 6 * s, 3 * s);
      break;
    }
    case "plan": {
      isoShadow(g, x, y + 1, 12 * s, 4 * s, 0.16);
      isoDiamond(g, x, y - 8 * s, 12 * s, 6 * s, ISO_COLORS.woodLight);
      g.fillStyle(ISO_COLORS.solar, 1);
      g.fillRect(x - 9 * s, y - 24 * s, 18 * s, 13 * s);
      g.fillStyle(ISO_COLORS.solarLight, 0.7);
      g.fillRect(x - 7 * s, y - 22 * s, 4 * s, 9 * s);
      g.lineStyle(1, ISO_COLORS.paper, 0.85);
      g.strokeRect(x - 9 * s, y - 24 * s, 18 * s, 13 * s);
      g.fillStyle(ISO_COLORS.paper, 0.9);
      g.fillRect(x + 1 * s, y - 21 * s, 6 * s, 1 * s);
      break;
    }
    case "stone": {
      isoShadow(g, x, y + 2, 13 * s, 5 * s, 0.2);
      g.fillStyle(ISO_COLORS.rockDark, 1);
      isoDiamond(g, x, y, 14 * s, 7 * s, ISO_COLORS.rockDark);
      g.fillStyle(ISO_COLORS.rock, 1);
      g.fillRoundedRect(x - 9 * s, y - 24 * s, 18 * s, 24 * s, 4 * s);
      g.fillStyle(0x6f9c4a, 0.6);
      g.fillEllipse(x - 2 * s, y - 18 * s, 10 * s, 6 * s);
      g.fillStyle(ISO_COLORS.gold, 0.7);
      g.fillCircle(x, y - 12 * s, 2 * s);
      g.lineStyle(1, 0xbfe0ff, 0.8);
      g.strokeCircle(x, y - 12 * s, 4 * s);
      break;
    }
  }
}
