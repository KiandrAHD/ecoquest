import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import type { DistrictId, MissionStatus } from "@/types";
import {
  ISO_COLORS,
  buildValleyMap,
  collectWaterTiles,
  createValleyDecorations,
  getDistrictAnchors,
  getValleyContentBounds,
  paintDistrictLandmark,
  paintValleyTerrain,
  VALLEY_SIZE,
  type DistrictAnchor,
  type MapBounds,
  type ValleyMap,
} from "@/game/art/valleyMap";
import { isoLabelChip } from "@/game/art/iso";

interface DistrictView {
  anchor: DistrictAnchor;
  landmark: Phaser.GameObjects.Graphics;
  ring: Phaser.GameObjects.Graphics;
  labelChip: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  statusDot: Phaser.GameObjects.Graphics;
  zone: Phaser.GameObjects.Zone;
  hovered: boolean;
}

const STATUS_COLOR: Record<string, number> = {
  available: 0x246747,
  active: 0xd9822b,
  locked: 0x8a9a8f,
  completed: 0x4d8b53,
  supporting: 0x3f6fa8,
};

const DISTRICT_GLYPH: Record<DistrictId, string> = {
  river: "◈",
  market: "▤",
  education: "✎",
  green: "❧",
  energy: "☀",
  waste: "♻",
};

/**
 * Interactive 2.5D isometric map of Nusantara Valley.
 *
 * The scene renders a real tile world: an elevated island with visible soil
 * cliffs, a carved winding river with banks and bridges, volumetric buildings,
 * dense vegetation, ground shadows and per-object depth sorting. Phaser owns
 * rendering, camera and pointer state only; district selection is reported to
 * React through the typed bridge and React owns the contextual panel.
 */
export class WorldMapScene extends Phaser.Scene {
  private map: ValleyMap | null = null;
  private districts: DistrictView[] = [];
  private waterCells: Array<{ x: number; y: number; phase: number }> = [];
  private waterShine: Phaser.GameObjects.Graphics | null = null;
  private fireflies: Phaser.GameObjects.Graphics[] = [];
  private selectedId: DistrictId = "river";
  private statusMap: Partial<Record<DistrictId, MissionStatus>> = {};
  private cleanupFns: Array<() => void> = [];
  private reducedMotion = false;
  private dragging = false;
  private dragMoved = false;
  private dragStart = { x: 0, y: 0, scrollX: 0, scrollY: 0 };
  private zoomFactor = 1;
  private baseZoom = 1;
  private contentBounds: MapBounds | null = null;
  private cameraBounds: Phaser.Geom.Rectangle | null = null;
  private zoomAnchorScreen: { x: number; y: number } | null = null;
  private zoomAnchorWorld: { x: number; y: number } | null = null;
  private fitCenter: { x: number; y: number } | null = null;
  private isFittedView = true;
  private bodyFont = "Nunito, sans-serif";
  private userFontScale = 1;

  constructor() {
    super({ key: SCENE_KEYS.WORLD_MAP });
  }

  create(): void {
    this.reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

    this.drawBackdrop();

    this.map = buildValleyMap();
    this.contentBounds = getValleyContentBounds(this.map);

    const terrain = this.add.graphics().setDepth(0);
    paintValleyTerrain(terrain, this.map);

    this.waterCells = collectWaterTiles(this.map);
    this.waterShine = this.add.graphics().setDepth(2);
    this.drawWaterShine(0);

    // Scenery and ambient props each get their own depth from their baseline,
    // so tall trees in front of buildings correctly overlap them.
    createValleyDecorations(this.map, this);
    this.createDistrictLandmarks();
    this.createAmbientLife();

    this.setupCamera();
    this.setupPointerControls();
    this.bindBridge();
    this.emitReady();

    this.cameras.main.fadeIn(this.reducedMotion ? 0 : 420, 24, 74, 50);
  }

  update(time: number, delta: number): void {
    if (!this.reducedMotion) {
      this.drawWaterShine(time);
      for (const fly of this.fireflies) {
        const baseX = fly.getData("baseX") as number;
        const baseY = fly.getData("baseY") as number;
        const phase = fly.getData("phase") as number;
        const speed = fly.getData("speed") as number;
        fly.x = baseX + Math.sin(time / 1900 + phase) * 40 * speed;
        fly.y = baseY + Math.cos(time / 1500 + phase) * 22 * speed;
        fly.setAlpha(0.45 + Math.sin(time / 700 + phase) * 0.3);
      }
    }

    for (const district of this.districts) {
      const isSelected = district.anchor.id === this.selectedId;
      const target = district.hovered ? 1 : isSelected ? 0.85 : 0.5;
      district.ring.alpha += (target - district.ring.alpha) * Math.min(1, delta * 0.008);
      const lift = district.hovered ? 4 : isSelected ? 2 : 0;
      const labelY = this.labelY(district.anchor) - lift;
      district.label.y += (labelY - district.label.y) * Math.min(1, delta * 0.012);
      district.labelChip.y = district.label.y;
      district.statusDot.y = district.label.y;
    }

    this.stepZoom(delta);
  }

  /**
   * Smooth zoom: ease the camera zoom toward its target while keeping the
   * current pointer anchor fixed in world space. Panning stays clamped inside
   * the island bounds so the map never scrolls into empty space.
   */
  private stepZoom(delta: number): void {
    const cam = this.cameras.main;
    const target = this.baseZoom * this.zoomFactor;
    if (Math.abs(cam.zoom - target) < 0.0004) return;

    const anchorWorld =
      this.zoomAnchorScreen && this.zoomAnchorWorld
        ? this.zoomAnchorWorld
        : cam.getWorldPoint(cam.width / 2, cam.height / 2);

    const next =
      cam.zoom < target
        ? Math.min(target, cam.zoom * (1 + Math.min(1, delta * 0.006)))
        : Math.max(target, cam.zoom * (1 - Math.min(1, delta * 0.006)));
    cam.setZoom(next);

    const after = cam.getWorldPoint(
      this.zoomAnchorScreen?.x ?? cam.width / 2,
      this.zoomAnchorScreen?.y ?? cam.height / 2,
    );
    cam.setScroll(cam.scrollX + (anchorWorld.x - after.x), cam.scrollY + (anchorWorld.y - after.y));
    this.clampCamera();
    void delta;
  }

  // --- world -------------------------------------------------------------

  private drawBackdrop(): void {
    const backdrop = this.add.graphics().setDepth(-100);
    const bands = 32;
    const height = VALLEY_SIZE.height;
    for (let i = 0; i < bands; i += 1) {
      const t = i / (bands - 1);
      const color = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.IntegerToColor(ISO_COLORS.skyTop),
        Phaser.Display.Color.IntegerToColor(ISO_COLORS.skyBottom),
        bands,
        i,
      );
      backdrop.fillStyle(Phaser.Display.Color.GetColor(color.r, color.g, color.b), 1);
      backdrop.fillRect(-200, (height / bands) * i - 200, VALLEY_SIZE.width + 400, height / bands + 2);
      void t;
    }
    // Warm sun glow
    backdrop.fillStyle(0xfff3c4, 0.55);
    backdrop.fillCircle(VALLEY_SIZE.width * 0.76, 150, 120);
    backdrop.fillStyle(0xfff8dd, 0.85);
    backdrop.fillCircle(VALLEY_SIZE.width * 0.76, 150, 60);

    // Distant hill silhouettes for depth behind the island.
    backdrop.fillStyle(0xa9d3a5, 0.55);
    backdrop.fillEllipse(VALLEY_SIZE.width * 0.24, 470, 760, 260);
    backdrop.fillStyle(0x99c996, 0.5);
    backdrop.fillEllipse(VALLEY_SIZE.width * 0.56, 430, 900, 240);
    backdrop.fillStyle(0x8ec08c, 0.45);
    backdrop.fillEllipse(VALLEY_SIZE.width * 0.82, 470, 700, 220);
  }

  private labelY(anchor: DistrictAnchor): number {
    return anchor.y - anchor.hitHeight * 0.66;
  }

  private createDistrictLandmarks(): void {
    if (!this.map) return;
    const anchors = getDistrictAnchors(this.map);

    for (const anchor of anchors) {
      const landmark = this.add.graphics().setDepth(anchor.y);
      paintDistrictLandmark(landmark, this.map, anchor.id);

      const ring = this.add.graphics().setDepth(anchor.y - 5);
      this.paintSelectionRing(ring, anchor);
      ring.setAlpha(anchor.id === this.selectedId ? 0.85 : 0.5);

      const label = this.add
        .text(anchor.x, this.labelY(anchor), anchor.name, {
          fontFamily: this.bodyFont,
          fontSize: `${Math.round(17 * this.userFontScale)}px`,
          fontStyle: "bold",
          color: "#20302b",
        })
        .setOrigin(0.5)
        .setDepth(6000);

      const chip = this.add.graphics().setDepth(5990);
      const labelChip = chip;
      chip.y = label.y;

      const dot = this.add.graphics().setDepth(6010);
      dot.y = label.y;

      const zone = this.add
        .zone(anchor.x, anchor.y - anchor.hitHeight * 0.32, anchor.hitWidth, anchor.hitHeight)
        .setOrigin(0.5)
        .setDepth(6100)
        .setInteractive({ useHandCursor: true });

      const view: DistrictView = {
        anchor,
        landmark,
        ring,
        labelChip,
        label,
        statusDot: dot,
        zone,
        hovered: false,
      };
      this.districts.push(view);
      this.paintLabel(view);

      zone.on("pointerover", () => {
        view.hovered = true;
        this.paintLabel(view);
        this.paintSelectionRing(ring, anchor, true);
        this.input.setDefaultCursor("pointer");
      });
      zone.on("pointerout", () => {
        view.hovered = false;
        this.paintLabel(view);
        this.paintSelectionRing(ring, anchor);
        this.input.setDefaultCursor("default");
      });
      zone.on("pointerup", () => {
        if (this.dragMoved) return;
        this.selectDistrict(anchor.id, true);
      });
    }
  }

  private paintSelectionRing(
    g: Phaser.GameObjects.Graphics,
    anchor: DistrictAnchor,
    hovered = false,
  ): void {
    g.clear();
    const color = hovered ? 0xffe8a3 : 0xffffff;
    g.lineStyle(hovered ? 3.2 : 2.4, color, hovered ? 0.95 : 0.6);
    g.strokeEllipse(anchor.x, anchor.y - 4, 168, 76);
    g.lineStyle(1.6, 0xe5bc50, 0.55);
    g.strokeEllipse(anchor.x, anchor.y - 4, 196, 90);
  }

  private paintLabel(view: DistrictView): void {
    const { label, labelChip, statusDot, anchor } = view;
    const isSelected = anchor.id === this.selectedId;
    const status = this.statusMap[anchor.id] ?? "available";
    const statusColor = STATUS_COLOR[status] ?? ISO_COLORS.ecoDark;
    const glyph = DISTRICT_GLYPH[anchor.id];
    const text = `${glyph}  ${anchor.name}`;
    label.setText(text);
    label.setColor(isSelected ? "#164a32" : "#20302b");
    label.setFontSize(isSelected ? 18 : 17);

    const width = label.width + 34;
    const height = 32;
    labelChip.clear();
    isoLabelChip(
      labelChip,
      anchor.x,
      0,
      width,
      height,
      isSelected ? 0xfffbe8 : 0xfffffb,
      isSelected ? 0xe5bc50 : statusColor,
      0.96,
    );
    statusDot.clear();
    if (status === "completed") {
      statusDot.fillStyle(0x4d8b53, 1);
      statusDot.fillCircle(anchor.x + width / 2 - 12, 1, 5);
      statusDot.lineStyle(1.8, 0xfffffb, 1);
      statusDot.beginPath();
      statusDot.moveTo(anchor.x + width / 2 - 15, 1);
      statusDot.lineTo(anchor.x + width / 2 - 13, 4);
      statusDot.lineTo(anchor.x + width / 2 - 9, -2);
      statusDot.strokePath();
    } else if (status === "locked") {
      statusDot.fillStyle(0x6f7d72, 1);
      statusDot.fillRoundedRect(anchor.x + width / 2 - 16, -4, 9, 8, 2);
      statusDot.lineStyle(1.6, 0x6f7d72, 1);
      statusDot.beginPath();
      statusDot.arc(anchor.x + width / 2 - 11.5, -4, 3, Math.PI, 0);
      statusDot.strokePath();
    } else {
      statusDot.fillStyle(statusColor, 1);
      statusDot.fillCircle(anchor.x + width / 2 - 12, 1, 4.6);
    }
  }

  private createAmbientLife(): void {
    for (let i = 0; i < 16; i += 1) {
      const g = this.add.graphics().setDepth(6200);
      g.fillStyle(i % 3 === 0 ? ISO_COLORS.gold : 0xffffff, 0.85);
      g.fillCircle(0, 0, 1.6 + (i % 3) * 0.7);
      const x = 260 + ((i * 271) % 1900);
      const y = 300 + ((i * 163) % 760);
      g.setPosition(x, y);
      g.setData("baseX", x);
      g.setData("baseY", y);
      g.setData("phase", i * 0.9);
      g.setData("speed", 0.6 + (i % 5) * 0.14);
      this.fireflies.push(g);
    }
  }

  private drawWaterShine(time: number): void {
    if (!this.waterShine) return;
    const g = this.waterShine;
    g.clear();
    const offsetTime = this.reducedMotion ? 0 : time;

    for (const cell of this.waterCells) {
      const wave = Math.sin(offsetTime / 900 + cell.phase);
      if (wave < 0.15) continue;
      const alpha = 0.18 + wave * 0.32;
      g.fillStyle(ISO_COLORS.waterFoam, alpha);
      g.fillEllipse(cell.x - 6 + wave * 8, cell.y - 1, 20 + wave * 8, 3.2);
      if (wave > 0.72) {
        g.fillStyle(0xffffff, alpha * 0.7);
        g.fillEllipse(cell.x + 10, cell.y + 5, 10, 2.2);
      }
    }
  }

  // --- camera ------------------------------------------------------------

  private setupCamera(): void {
    const cam = this.cameras.main;
    const content = this.contentBounds ?? {
      x: 0,
      y: 0,
      width: VALLEY_SIZE.width,
      height: VALLEY_SIZE.height,
      centerX: VALLEY_SIZE.width / 2,
      centerY: VALLEY_SIZE.height / 2,
      right: VALLEY_SIZE.width,
      bottom: VALLEY_SIZE.height,
    };
    const padding = 44;
    this.cameraBounds = new Phaser.Geom.Rectangle(
      content.x - padding,
      content.y - padding,
      content.width + padding * 2,
      content.height + padding * 2,
    );
    cam.setBounds(
      this.cameraBounds.x,
      this.cameraBounds.y,
      this.cameraBounds.width,
      this.cameraBounds.height,
    );
    this.baseZoom = this.computeBaseZoom();
    this.fitCenter = { x: content.centerX, y: content.centerY };
    this.setCameraZoom(this.zoomFactor, false);
    this.focusCamera(this.fitCenter, false);
  }

  private computeBaseZoom(): number {
    const width = this.scale.width;
    const height = this.scale.height;
    const content = this.contentBounds;
    if (!content || width <= 0 || height <= 0) return 0.5;
    // Fit 90% of the canvas with actual island content. The clamp floor is low
    // so narrow mobile cards can still show the whole island instead of
    // cropping it, while the ceiling keeps very wide screens from over-zoom.
    const fitWidth = (width * 0.9) / content.width;
    const fitHeight = (height * 0.9) / content.height;
    return Phaser.Math.Clamp(Math.min(fitWidth, fitHeight), 0.1, 1.4);
  }

  private setCameraZoom(factor: number, smooth = true): void {
    this.zoomFactor = Phaser.Math.Clamp(factor, 0.72, 2.4);
    this.isFittedView = Math.abs(this.zoomFactor - 1) < 0.001;
    if (!smooth) this.cameras.main.setZoom(this.baseZoom * this.zoomFactor);
  }

  private getFocusedPoint(districtId: DistrictId): { x: number; y: number } {
    const district = this.districts.find((item) => item.anchor.id === districtId);
    if (!district) return { x: VALLEY_SIZE.width / 2, y: VALLEY_SIZE.height / 2 };
    return { x: district.anchor.focusX, y: district.anchor.focusY };
  }

  private focusCamera(point: { x: number; y: number }, animate: boolean): void {
    const cam = this.cameras.main;
    const bounds = this.cameraBounds;
    if (!bounds) return;
    const halfW = cam.width / cam.zoom / 2;
    const halfH = cam.height / cam.zoom / 2;
    const targetX = Phaser.Math.Clamp(
      point.x - halfW,
      bounds.left,
      Math.max(bounds.left, bounds.right - halfW * 2),
    );
    const targetY = Phaser.Math.Clamp(
      point.y - halfH,
      bounds.top,
      Math.max(bounds.top, bounds.bottom - halfH * 2),
    );

    if (animate && !this.reducedMotion) {
      this.tweens.add({
        targets: cam,
        scrollX: targetX,
        scrollY: targetY,
        duration: 560,
        ease: "Cubic.easeInOut",
      });
    } else {
      cam.setScroll(targetX, targetY);
    }
  }

  private clampCamera(): void {
    const bounds = this.cameraBounds;
    const cam = this.cameras.main;
    if (!bounds) return;
    const halfW = cam.width / cam.zoom / 2;
    const halfH = cam.height / cam.zoom / 2;
    cam.setScroll(
      Phaser.Math.Clamp(cam.scrollX, bounds.left, Math.max(bounds.left, bounds.right - halfW * 2)),
      Phaser.Math.Clamp(cam.scrollY, bounds.top, Math.max(bounds.top, bounds.bottom - halfH * 2)),
    );
  }

  private setupPointerControls(): void {
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      this.dragging = true;
      this.dragMoved = false;
      this.dragStart = {
        x: pointer.x,
        y: pointer.y,
        scrollX: this.cameras.main.scrollX,
        scrollY: this.cameras.main.scrollY,
      };
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (!this.dragging || !pointer.isDown) return;
      const dx = pointer.x - this.dragStart.x;
      const dy = pointer.y - this.dragStart.y;
      if (Math.hypot(dx, dy) > 6) this.dragMoved = true;
      const cam = this.cameras.main;
      cam.setScroll(this.dragStart.scrollX - dx / cam.zoom, this.dragStart.scrollY - dy / cam.zoom);
      this.clampCamera();
    });

    this.input.on("pointerup", () => {
      this.dragging = false;
      window.setTimeout(() => {
        this.dragMoved = false;
      }, 0);
    });

    this.input.on(
      "wheel",
      (pointer: Phaser.Input.Pointer, _objects: unknown, _dx: number, dy: number) => {
        const cam = this.cameras.main;
        this.zoomAnchorScreen = { x: pointer.x, y: pointer.y };
        this.zoomAnchorWorld = cam.getWorldPoint(pointer.x, pointer.y);
        this.setCameraZoom(this.zoomFactor * (dy > 0 ? 0.9 : 1.1));
        this.isFittedView = false;
      },
    );

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.cleanupFns.push(() => this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this));
  }

  private handleResize(): void {
    const cam = this.cameras.main;
    this.baseZoom = this.computeBaseZoom();
    cam.setZoom(this.baseZoom * this.zoomFactor);
    this.clampCamera();
    this.focusCamera(this.isFittedView && this.fitCenter ? this.fitCenter : this.getFocusedPoint(this.selectedId), false);
  }

  // --- bridge ------------------------------------------------------------

  private bindBridge(): void {
    this.cleanupFns.push(
      gameBridge.on(GAME_EVENTS.SET_MAP_STATE, (payload) => {
        if (payload.statuses) {
          this.statusMap = payload.statuses;
          for (const district of this.districts) this.paintLabel(district);
        }
        if (payload.selectedDistrictId && payload.selectedDistrictId !== this.selectedId) {
          this.selectedId = payload.selectedDistrictId;
          for (const district of this.districts) {
            this.paintLabel(district);
            this.paintSelectionRing(district.ring, district.anchor);
            district.ring.setAlpha(district.anchor.id === this.selectedId ? 0.85 : 0.5);
          }
          this.focusCamera(this.getFocusedPoint(this.selectedId), true);
        }
      }),
      gameBridge.on(GAME_EVENTS.FOCUS_DISTRICT, (payload) => {
        this.selectDistrict(payload.districtId, false);
      }),
      gameBridge.on(GAME_EVENTS.MAP_ZOOM, (payload) => {
        if (payload.direction === "fit") {
          this.zoomAnchorScreen = null;
          this.zoomAnchorWorld = null;
          this.setCameraZoom(1);
          this.focusCamera(this.fitCenter ?? this.getFocusedPoint(this.selectedId), true);
          return;
        }
        const factor = payload.direction === "in" ? this.zoomFactor * 1.16 : this.zoomFactor * 0.86;
        this.setCameraZoom(factor);
        this.focusCamera(this.getFocusedPoint(this.selectedId), true);
      }),
      gameBridge.on(GAME_EVENTS.RESET_MAP_VIEW, () => {
        this.zoomAnchorScreen = null;
        this.zoomAnchorWorld = null;
        this.setCameraZoom(1, false);
        this.focusCamera(this.fitCenter ?? this.getFocusedPoint(this.selectedId), !this.reducedMotion);
      }),
      gameBridge.on(GAME_EVENTS.SET_WORLD_PREFS, (payload) => {
        this.reducedMotion = payload.reducedMotion;
        this.bodyFont = payload.bodyFont;
        this.userFontScale = payload.fontScale;
        for (const district of this.districts) {
          district.label.setFontFamily(this.bodyFont).setFontSize(
            district.anchor.id === this.selectedId
              ? Math.round(18 * this.userFontScale)
              : Math.round(17 * this.userFontScale),
          );
          this.paintLabel(district);
        }
      }),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.dispose());
  }

  private dispose(): void {
    for (const fn of this.cleanupFns) fn();
    this.cleanupFns = [];
  }

  private emitReady(): void {
    gameBridge.emit(GAME_EVENTS.MAP_READY, { sceneKey: SCENE_KEYS.WORLD_MAP });
  }

  /** Selects a district, updates visual state and reports it to React. */
  selectDistrict(districtId: DistrictId, fromPointer: boolean): void {
    this.selectedId = districtId;
    for (const district of this.districts) {
      this.paintLabel(district);
      this.paintSelectionRing(district.ring, district.anchor);
      district.ring.setAlpha(district.anchor.id === districtId ? 0.9 : 0.5);
    }
    this.focusCamera(this.getFocusedPoint(districtId), true);
    gameBridge.emit(GAME_EVENTS.DISTRICT_SELECTED, { districtId, fromPointer });
  }

  setStatuses(statuses: Partial<Record<DistrictId, MissionStatus>>, selectedDistrictId?: DistrictId): void {
    this.statusMap = statuses;
    if (selectedDistrictId) this.selectedId = selectedDistrictId;
    for (const district of this.districts) this.paintLabel(district);
  }
}

/** World size exposed to React overlays that need it. */
export const WORLD_MAP_LAYOUT = { width: VALLEY_SIZE.width, height: VALLEY_SIZE.height } as const;