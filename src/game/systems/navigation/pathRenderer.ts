import type Phaser from "phaser";
import { ISO_COLORS, isoLabelChip } from "@/game/art/iso";
import type { QuestRoute } from "./navigationTypes";

export interface NavigationPathRendererOptions {
  fontFamily?: string;
  reducedMotion?: boolean;
}

interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  length: number;
}

function buildSegments(points: Array<{ x: number; y: number }>): Segment[] {
  const segments: Segment[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const a = points[index];
    const b = points[index + 1];
    segments.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, length: Math.hypot(b.x - a.x, b.y - a.y) });
  }
  return segments;
}

/** Titik pada polyline berdasarkan jarak dari awal. */
function pointAtDistance(segments: Segment[], distance: number): { x: number; y: number } | null {
  let remaining = distance;
  for (const segment of segments) {
    if (remaining <= segment.length) {
      const t = segment.length === 0 ? 0 : remaining / segment.length;
      return { x: segment.ax + (segment.bx - segment.ax) * t, y: segment.ay + (segment.by - segment.ay) * t };
    }
    remaining -= segment.length;
  }
  const last = segments[segments.length - 1];
  return last ? { x: last.bx, y: last.by } : null;
}

/**
 * Menggambar jalur emas, chevron bergerak, beacon tujuan, dan ring target.
 *
 * Renderer ini hanya punya state grafis. Sumber kebenaran rute tetap
 * `QuestNavigator`; renderer tidak pernah menghitung tujuan sendiri.
 */
export class NavigationPathRenderer {
  private readonly pathGraphics: Phaser.GameObjects.Graphics;
  private readonly beaconGraphics: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly labelChip: Phaser.GameObjects.Graphics;
  private readonly fontFamily: string;
  private reducedMotion: boolean;
  private lastRoute: QuestRoute | null = null;

  constructor(scene: Phaser.Scene, options: NavigationPathRendererOptions = {}) {
    this.fontFamily = options.fontFamily ?? "Nunito, sans-serif";
    this.reducedMotion = options.reducedMotion ?? false;
    // Jalur berada di atas terrain (depth 0/3) tetapi di bawah prop & pemain.
    this.pathGraphics = scene.add.graphics().setDepth(1.6);
    this.beaconGraphics = scene.add.graphics().setDepth(9000);
    this.labelChip = scene.add.graphics().setDepth(9000).setVisible(false);
    this.label = scene.add
      .text(0, 0, "", {
        fontFamily: this.fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#3a2a06",
      })
      .setOrigin(0.5)
      .setDepth(9001)
      .setVisible(false);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    this.render(this.lastRoute, 0);
  }

  setFontFamily(fontFamily: string): void {
    this.label.setFontFamily(fontFamily);
  }

  /** Hapus seluruh visual navigasi (objective selesai atau misi berhenti). */
  clear(): void {
    this.lastRoute = null;
    this.pathGraphics.clear();
    this.beaconGraphics.clear();
    this.labelChip.clear();
    this.label.setVisible(false);
    this.labelChip.setVisible(false);
  }

  render(route: QuestRoute | null, time: number): void {
    this.lastRoute = route;
    this.pathGraphics.clear();
    this.beaconGraphics.clear();

    if (!route || route.state === "missing-hotspot") {
      this.label.setVisible(false);
      this.labelChip.setVisible(false);
      return;
    }

    const target = route.target;
    if (!target) {
      this.label.setVisible(false);
      this.labelChip.setVisible(false);
      return;
    }

    if (route.state === "path" && route.waypoints.length > 1) {
      this.drawPath(route.waypoints, time);
    }
    this.drawBeacon(target, time);
    this.drawLabel(target, route);
  }

  private drawPath(points: Array<{ x: number; y: number }>, time: number): void {
    const g = this.pathGraphics;
    const segments = buildSegments(points);
    const totalLength = segments.reduce((sum, segment) => sum + segment.length, 0);
    if (totalLength === 0) return;

    // Garis dasar emas transparan sebagai "jalan".
    g.lineStyle(9, ISO_COLORS.gold, 0.18);
    this.strokePolyline(g, points);
    g.lineStyle(3, ISO_COLORS.goldDark, 0.55);
    this.strokePolyline(g, points);

    const spacing = 34;
    const chevronLength = 13;
    const flow = this.reducedMotion ? 0 : (time / 22) % spacing;
    for (let distance = flow; distance < totalLength - 4; distance += spacing) {
      const point = pointAtDistance(segments, distance);
      if (!point) continue;
      const ahead = pointAtDistance(segments, Math.min(distance + chevronLength, totalLength));
      const behind = pointAtDistance(segments, Math.max(distance - chevronLength, 0));
      if (!ahead || !behind) continue;
      const dx = ahead.x - behind.x;
      const dy = ahead.y - behind.y;
      const length = Math.hypot(dx, dy) || 1;
      const nx = dx / length;
      const ny = dy / length;

      const alpha = this.reducedMotion ? 0.55 : 0.45 + 0.35 * Math.sin(distance / 26 + time / 260);
      g.lineStyle(4, ISO_COLORS.paper, alpha);
      g.beginPath();
      g.moveTo(point.x - nx * 7 - ny * 7, point.y - ny * 7 + nx * 7);
      g.lineTo(point.x + nx * 3, point.y + ny * 3);
      g.lineTo(point.x - nx * 7 + ny * 7, point.y - ny * 7 - nx * 7);
      g.strokePath();
    }
  }

  private strokePolyline(g: Phaser.GameObjects.Graphics, points: Array<{ x: number; y: number }>): void {
    g.beginPath();
    g.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      g.lineTo(points[index].x, points[index].y);
    }
    g.strokePath();
  }

  private drawBeacon(target: { x: number; y: number }, time: number): void {
    const g = this.beaconGraphics;
    const pulse = this.reducedMotion ? 0.85 : 0.75 + 0.25 * Math.sin(time / 320);
    const bob = this.reducedMotion ? 0 : Math.sin(time / 420) * 4;

    // Ring target yang berdenyut lembut.
    g.lineStyle(3, ISO_COLORS.gold, 0.9 * pulse);
    g.strokeEllipse(target.x, target.y + 10, 74, 30);
    g.lineStyle(2, ISO_COLORS.paper, 0.7 * pulse);
    g.strokeEllipse(target.x, target.y + 10, 96, 40);

    // Pin tujuan.
    const topY = target.y - 66 + bob;
    g.fillStyle(ISO_COLORS.gold, 0.98);
    g.fillCircle(target.x, topY, 13);
    g.fillStyle(ISO_COLORS.goldDark, 0.98);
    g.fillTriangle(target.x - 6, topY + 8, target.x + 6, topY + 8, target.x, topY + 20);
    g.fillStyle(ISO_COLORS.paper, 1);
    g.fillCircle(target.x, topY, 5.5);
    g.lineStyle(2, ISO_COLORS.ink, 0.55);
    g.strokeCircle(target.x, topY, 13);

    // Garis vertikal tipis dari pin ke tanah supaya arah jelas.
    g.lineStyle(2, ISO_COLORS.gold, 0.35);
    g.beginPath();
    g.moveTo(target.x, topY + 20);
    g.lineTo(target.x, target.y + 8);
    g.strokePath();
  }

  private drawLabel(target: { x: number; y: number }, route: QuestRoute): void {
    const text = route.state === "unreachable" ? "Tujuan belum terjangkau" : "Tujuan";
    this.label.setText(text).setVisible(true);
    const width = this.label.width + 24;
    const y = target.y - 92;
    this.labelChip.clear();
    isoLabelChip(this.labelChip, target.x, y, width, 24, 0xfff7d6, 0xe5bc50, 0.95);
    this.labelChip.setVisible(true);
    this.label.setPosition(target.x, y);
  }

  destroy(): void {
    this.pathGraphics.destroy();
    this.beaconGraphics.destroy();
    this.label.destroy();
    this.labelChip.destroy();
  }
}