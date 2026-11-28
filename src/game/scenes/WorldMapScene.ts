import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import type { DistrictId } from "@/types";
import {
  DISTRICT_ANCHORS,
  VALLEY_SIZE,
  createAmbientParticles,
  createClouds,
  getDistrictAnchor,
  paintDistrictLandmarks,
  paintValleyBase,
  type DistrictAnchor,
} from "@/game/art/valleyMap";
import { WORLD_COLORS, drawShadow, fillRoundRect, strokeRoundRect } from "@/game/art/primitives";

interface MarkerView {
  anchor: DistrictAnchor;
  container: Phaser.GameObjects.Container;
  pin: Phaser.GameObjects.Graphics;
  labelBg: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  hitArea: Phaser.GameObjects.Zone;
  hovered: boolean;
}

const STATUS_COLOR: Record<string, number> = {
  available: 0x246747,
  active: 0xd9822b,
  locked: 0x8a9a8f,
  completed: 0x4d8b53,
  supporting: 0x3f6fa8,
};

/**
 * Interactive 2.5D world map of Nusantara Valley.
 *
 * Phaser owns rendering, camera and pointer state only. District selection is
 * reported to React through the typed bridge; React renders the contextual
 * district panel. This scene never stores domain state (mission status,
 * budget, indicators) — it receives presentation updates via SET_MAP_STATE.
 */
export class WorldMapScene extends Phaser.Scene {
  private markers: MarkerView[] = [];
  private clouds: Phaser.GameObjects.Container[] = [];
  private particles: Phaser.GameObjects.Graphics[] = [];
  private waterShine: Phaser.GameObjects.Graphics | null = null;
  private selectedId: DistrictId = "river";
  private statusMap: Partial<Record<DistrictId, string>> = {};
  private cleanupFns: Array<() => void> = [];
  private reducedMotion = false;

  constructor() {
    super({ key: SCENE_KEYS.WORLD_MAP });
  }

  create(): void {
    this.reducedMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

    const base = this.add.graphics();
    paintValleyBase(base);
    base.setDepth(0);

    const landmarks = this.add.graphics();
    paintDistrictLandmarks(landmarks);
    landmarks.setDepth(10);

    this.waterShine = this.add.graphics().setDepth(12);
    this.drawWaterShine(0);

    this.clouds = createClouds(this);
    this.clouds.forEach((cloud) => cloud.setDepth(60));
    this.particles = createAmbientParticles(this);
    this.particles.forEach((particle) => particle.setDepth(65));

    this.createMarkers();
    this.setupCamera();
    this.bindBridge();
    this.emitReady();

    this.cameras.main.fadeIn(this.reducedMotion ? 0 : 380, 22, 74, 50);
    this.scene.setVisible(true);
  }

  update(time: number, delta: number): void {
    if (!this.reducedMotion) {
      for (const cloud of this.clouds) {
        const speed = (cloud.getData("speed") as number) ?? 0.01;
        cloud.x -= delta * speed;
        if (cloud.x < -160) {
          cloud.x = VALLEY_SIZE.width + 160;
        }
      }
      for (const particle of this.particles) {
        const baseX = particle.getData("baseX") as number;
        const baseY = particle.getData("baseY") as number;
        const phase = particle.getData("phase") as number;
        const speed = particle.getData("speed") as number;
        particle.y = baseY + Math.sin(time / 1400 + phase) * 26;
        particle.x = baseX + Math.sin(time / 2600 + phase) * 34;
        particle.rotation += delta * 0.0004 * speed;
      }
    }
    this.drawWaterShine(time);
    for (const marker of this.markers) {
      const isSelected = marker.anchor.id === this.selectedId;
      const targetScale = marker.hovered ? 1.14 : isSelected ? 1.08 : 1;
      const current = marker.container.scaleX;
      const next = current + (targetScale - current) * Math.min(1, delta * 0.012);
      marker.container.setScale(next);
    }
  }

  // --- setup ---------------------------------------------------------------

  private createMarkers(): void {
    for (const anchor of DISTRICT_ANCHORS) {
      const container = this.add.container(anchor.x, anchor.y - 70).setDepth(70);
      const pin = this.add.graphics();
      const labelBg = this.add.graphics();
      const label = this.add
        .text(0, 0, anchor.name, {
          fontFamily: "Nunito, sans-serif",
          fontSize: "17px",
          fontStyle: "bold",
          color: "#20302b",
        })
        .setOrigin(0.5);

      const marker: MarkerView = { anchor, container, pin, labelBg, label, hitArea: undefined as unknown as Phaser.GameObjects.Zone, hovered: false };
      this.paintMarker(marker);

      const width = Math.max(150, label.width + 44);
      const hitArea = this.add
        .zone(0, -6, width, 88)
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      container.add([labelBg, label, pin, hitArea]);
      marker.hitArea = hitArea;

      hitArea.on("pointerover", () => {
        marker.hovered = true;
        this.paintMarker(marker);
        this.input.setDefaultCursor("pointer");
      });
      hitArea.on("pointerout", () => {
        marker.hovered = false;
        this.paintMarker(marker);
        this.input.setDefaultCursor("default");
      });
      hitArea.on("pointerup", () => this.selectDistrict(anchor.id, true));

      this.markers.push(marker);
    }
    this.refreshMarkerStyles();
  }

  private paintMarker(marker: MarkerView): void {
    const { pin, labelBg, label, anchor } = marker;
    const isSelected = anchor.id === this.selectedId;
    const status = this.statusMap[anchor.id] ?? "available";
    const statusColor = STATUS_COLOR[status] ?? WORLD_COLORS.ecoDark;
    pin.clear();
    labelBg.clear();

    const scale = marker.hovered ? 1.06 : 1;
    // label pill above pin
    labelBg.fillStyle(0xfffffb, 0.95);
    labelBg.fillRoundedRect(-label.width / 2 - 16, -74, label.width + 32, 30, 15);
    labelBg.lineStyle(isSelected ? 3 : 2, isSelected ? 0x246747 : statusColor, isSelected ? 1 : 0.6);
    labelBg.strokeRoundedRect(-label.width / 2 - 16, -74, label.width + 32, 30, 15);
    label.setY(-59);
    label.setColor(isSelected ? "#164a32" : "#20302b");

    // status dot inside label
    pin.fillStyle(statusColor, 1);
    pin.fillCircle(-label.width / 2 - 4, -59, 5);

    // pin body (teardrop)
    const pinColor = isSelected ? 0x246747 : statusColor;
    drawShadow(pin, 0, 2, 16 * scale, 6 * scale, 0.28);
    pin.fillStyle(pinColor, 1);
    pin.beginPath();
    pin.moveTo(0, 4);
    pin.lineTo(-15 * scale, -26 * scale);
    pin.lineTo(-15 * scale, -44 * scale);
    pin.lineTo(15 * scale, -44 * scale);
    pin.lineTo(15 * scale, -26 * scale);
    pin.closePath();
    pin.fillPath();
    pin.lineStyle(3, 0xfffffb, 1);
    pin.strokePath();
    pin.fillStyle(0xfffffb, 1);
    pin.fillCircle(0, -35 * scale, 8 * scale);
    pin.fillStyle(pinColor, 1);
    pin.fillCircle(0, -35 * scale, 4 * scale);

    // selection halo
    if (isSelected) {
      pin.lineStyle(3, 0xe5bc50, 0.95);
      pin.strokeEllipse(0, 2, 54, 20);
    }

    // visited/completed tick
    if (status === "completed") {
      pin.fillStyle(0x4d8b53, 1);
      pin.fillCircle(12, -62, 8);
      pin.lineStyle(2.4, 0xfffffb, 1);
      pin.beginPath();
      pin.moveTo(8, -62);
      pin.lineTo(11, -59);
      pin.lineTo(16, -65);
      pin.strokePath();
    } else if (status === "locked") {
      pin.fillStyle(0xffffff, 0.9);
      pin.fillRoundedRect(7, -68, 12, 10, 2);
      pin.lineStyle(2, 0xffffff, 0.9);
      pin.beginPath();
      pin.arc(13, -68, 4, Math.PI, 0);
      pin.strokePath();
    }
  }

  private refreshMarkerStyles(): void {
    for (const marker of this.markers) {
      this.paintMarker(marker);
    }
  }

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(-40, -20, VALLEY_SIZE.width + 80, VALLEY_SIZE.height + 60);
    const zoom = this.computeZoom();
    cam.setZoom(zoom);
    // Start focused on the selected district; if it overflows, center it.
    this.focusCamera(this.getFocusedPoint(this.selectedId), false);
  }

  private computeZoom(): number {
    const width = this.scale.width;
    const height = this.scale.height;
    const fit = Math.min(width / (VALLEY_SIZE.width * 0.92), height / (VALLEY_SIZE.height * 0.92));
    return Phaser.Math.Clamp(fit, 0.4, 1.05);
  }

  private getFocusedPoint(districtId: DistrictId): { x: number; y: number } {
    const anchor = getDistrictAnchor(districtId);
    // Bias the view a little above the marker so the panel/labels stay visible.
    return { x: anchor.x, y: anchor.y - 60 };
  }

  private focusCamera(point: { x: number; y: number }, animate: boolean): void {
    const cam = this.cameras.main;
    const halfW = cam.width / cam.zoom / 2;
    const halfH = cam.height / cam.zoom / 2;
    const targetX = Phaser.Math.Clamp(point.x, halfW - 20, Math.max(halfW - 20, VALLEY_SIZE.width - halfW + 20));
    const targetY = Phaser.Math.Clamp(point.y, halfH - 20, Math.max(halfH - 20, VALLEY_SIZE.height - halfH + 20));
    if (animate && !this.reducedMotion) {
      this.tweens.add({
        targets: cam,
        scrollX: targetX - halfW,
        scrollY: targetY - halfH,
        duration: 520,
        ease: "Cubic.easeInOut",
      });
    } else {
      cam.setScroll(targetX - halfW, targetY - halfH);
    }
  }

  private bindBridge(): void {
    const cleanup: Array<() => void> = [
      gameBridge.on(GAME_EVENTS.SET_MAP_STATE, (payload) => {
        if (payload.statuses) {
          this.statusMap = payload.statuses;
          this.refreshMarkerStyles();
        }
        if (payload.selectedDistrictId && payload.selectedDistrictId !== this.selectedId) {
          this.selectedId = payload.selectedDistrictId;
          this.refreshMarkerStyles();
          this.focusCamera(this.getFocusedPoint(this.selectedId), true);
        }
      }),
      gameBridge.on(GAME_EVENTS.FOCUS_DISTRICT, (payload) => {
        this.selectDistrict(payload.districtId, false);
      }),
    ];
    this.cleanupFns.push(...cleanup);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.dispose());
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.cleanupFns.push(() => this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this));
  }

  private handleResize(): void {
    const cam = this.cameras.main;
    cam.setZoom(this.computeZoom());
    this.focusCamera(this.getFocusedPoint(this.selectedId), false);
  }

  private dispose(): void {
    for (const fn of this.cleanupFns) {
      fn();
    }
    this.cleanupFns = [];
  }

  private emitReady(): void {
    gameBridge.emit(GAME_EVENTS.MAP_READY, { sceneKey: SCENE_KEYS.WORLD_MAP });
  }

  /** Select a district and report it to React. */
  selectDistrict(districtId: DistrictId, fromPointer: boolean): void {
    this.selectedId = districtId;
    this.refreshMarkerStyles();
    this.focusCamera(this.getFocusedPoint(districtId), true);
    gameBridge.emit(GAME_EVENTS.DISTRICT_SELECTED, { districtId, fromPointer });
  }

  /** Repaint markers when React pushes fresh statuses. */
  setStatuses(statuses: Partial<Record<DistrictId, string>>, selectedDistrictId?: DistrictId): void {
    this.statusMap = statuses;
    if (selectedDistrictId) {
      this.selectedId = selectedDistrictId;
    }
    this.refreshMarkerStyles();
  }

  private drawWaterShine(time: number): void {
    if (!this.waterShine) return;
    const g = this.waterShine;
    g.clear();
    g.lineStyle(3, WORLD_COLORS.waterLight, 0.55);
    const offset = this.reducedMotion ? 0 : Math.sin(time / 700) * 12;
    g.beginPath();
    g.moveTo(560 + offset, 742);
    g.lineTo(636 + offset, 748);
    g.strokePath();
    g.beginPath();
    g.moveTo(806 + offset * 0.6, 452);
    g.lineTo(860 + offset * 0.6, 458);
    g.strokePath();
    g.fillStyle(0xffffff, 0.5);
    g.fillEllipse(1010 + offset, 906, 60, 6);
    g.fillEllipse(1260 - offset, 916, 48, 5);
  }
}

/** Small helper used by React overlays that need the map world size. */
export const WORLD_MAP_LAYOUT = { width: VALLEY_SIZE.width, height: VALLEY_SIZE.height } as const;
export { fillRoundRect, strokeRoundRect };
