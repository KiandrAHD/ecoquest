import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import type { InteractablePayload } from "@/game/bridge/events";
import type { InteractableType } from "@/types";
import { ISO, ISO_COLORS, isoCharacter, isoLabelChip } from "@/game/art/iso";
import {
  VILLAGE_GRID,
  VILLAGE_ORIGIN,
  VILLAGE_SIZE,
  buildVillage,
  buildVillageMap,
  keyOf,
  paintVillageTerrain,
  type Hotspot,
  type VillageBuild,
  type VillageMap,
} from "@/game/art/riverVillage";

const PLAYER_SPEED = 208; // world px per second
const PLAYER_ELEVATION = ISO.elevationStep;
const PLAYER_RADIUS = 9;
const INTERACT_RADIUS = 96;

const MISSION_ID = "save-our-river" as const;

/**
 * River District — playable Mission 01 world.
 *
 * Renders the same isometric art language as the world map. The scene owns
 * transient runtime state only (position, animation phase, camera, hovered
 * hotspot). Mission progress, panels and pause state are owned by React and
 * exchanged through the typed bridge.
 */
export class WorldScene extends Phaser.Scene {
  private map: VillageMap | null = null;
  private village: VillageBuild | null = null;
  private player: Phaser.GameObjects.Container | null = null;
  private playerGraphics: Phaser.GameObjects.Graphics | null = null;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: Record<string, Phaser.Input.Keyboard.Key> | null = null;
  private touchInput = { up: false, down: false, left: false, right: false };
  private facing: "up" | "down" | "left" | "right" = "down";
  private walkPhase = 0;
  private moving = false;
  private targetPoint: { x: number; y: number; hotspotId: string | null } | null = null;

  private waterShine: Phaser.GameObjects.Graphics | null = null;
  private highlightRing: Phaser.GameObjects.Graphics | null = null;
  private promptChip: Phaser.GameObjects.Graphics | null = null;
  private promptText: Phaser.GameObjects.Text | null = null;
  private pauseOverlay: Phaser.GameObjects.Container | null = null;
  private hintText: Phaser.GameObjects.Text | null = null;
  private particles: Phaser.GameObjects.Graphics[] = [];
  private hovered: Hotspot | null = null;
  private reportedTargetId: string | null | undefined = undefined;
  private visited = new Set<string>();
  private paused = false;
  private cleanupFns: Array<() => void> = [];
  private reducedMotion = false;
  private showInteractionPrompts = true;
  private cameraFollowEnabled = true;
  private bodyFont = "Nunito, sans-serif";
  private displayFont = "Baloo 2, sans-serif";
  private userFontScale = 1;

  constructor() {
    super({ key: SCENE_KEYS.WORLD });
  }

  create(): void {
    // A scene restart re-runs create() on the same instance, so per-run state
    // must be reset explicitly or a restarted mission would still count old
    // discoveries as visited.
    this.visited.clear();
    this.hovered = null;
    this.reportedTargetId = undefined;
    this.targetPoint = null;
    this.paused = false;
    this.touchInput = { up: false, down: false, left: false, right: false };

    this.reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

    this.map = buildVillageMap();
    const terrain = this.add.graphics().setDepth(0);
    paintVillageTerrain(terrain, this.map);

    this.waterShine = this.add.graphics().setDepth(3);
    this.village = buildVillage(this, this.map);

    this.highlightRing = this.add.graphics().setDepth(4);
    this.createHotspotZones();
    this.createParticles();
    this.createPlayer();
    this.createPrompt();
    this.createHud();
    this.createInput();
    this.setupCamera();
    this.bindBridge();

    gameBridge.emit(GAME_EVENTS.MISSION_SCENE_READY, {
      missionId: MISSION_ID,
      districtId: "river",
      objectiveTotal: this.village?.hotspots.length,
    });
    gameBridge.emit(GAME_EVENTS.GAME_READY, { sceneKey: SCENE_KEYS.WORLD });

    this.cameras.main.fadeIn(this.reducedMotion ? 0 : 420, 24, 74, 50);
  }

  update(time: number, delta: number): void {
    if (!this.map || !this.village || !this.player || !this.playerGraphics) return;

    this.drawWaterShine(time);
    this.village.update(time, delta);

    if (!this.paused) {
      this.updateMovement(delta);
      this.updateProximity();
      if (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.E)) {
        this.interact(this.hovered);
      }
    }

    this.updatePrompt();
    this.drawPlayer();
    this.player.setDepth(this.player.y + 1);
    this.highlightRing?.setAlpha(0.55 + Math.sin(time / 380) * 0.3);
    this.animateParticles(time);
  }

  // --- setup -------------------------------------------------------------

  private createPlayer(): void {
    if (!this.village) return;
    this.playerGraphics = this.add.graphics();
    this.player = this.add.container(this.village.spawn.x, this.village.spawn.y, [this.playerGraphics]);
    this.player.setDepth(this.village.spawn.y + 1);
  }

  private drawPlayer(): void {
    if (!this.playerGraphics) return;
    const g = this.playerGraphics;
    g.clear();
    isoCharacter(g, 0, 0, {
      direction: this.facing,
      phase: this.walkPhase,
      moving: this.moving,
      scale: 1.12,
      shirt: ISO_COLORS.playerShirt,
      shirtDark: ISO_COLORS.playerShirtDark,
      pants: ISO_COLORS.playerPants,
      backpack: ISO_COLORS.gold,
      hat: null,
    });
  }

  private createHotspotZones(): void {
    if (!this.village) return;
    for (const hotspot of this.village.hotspots) {
      const zone = this.add
        .zone(hotspot.x, hotspot.y - 22, 116, 116)
        .setOrigin(0.5)
        .setDepth(hotspot.y + 30)
        .setInteractive({ useHandCursor: true });
      zone.on("pointerup", () => {
        if (this.paused) return;
        this.walkToHotspot(hotspot);
      });
    }
  }

  private createParticles(): void {
    for (let i = 0; i < 14; i += 1) {
      const g = this.add.graphics().setDepth(7000);
      g.fillStyle(i % 3 === 0 ? ISO_COLORS.gold : ISO_COLORS.leafLight, 0.8);
      g.fillEllipse(0, 0, 3 + (i % 3), 2 + (i % 2));
      const x = 200 + ((i * 197) % 1200);
      const y = 260 + ((i * 131) % 620);
      g.setPosition(x, y);
      g.setData("baseX", x);
      g.setData("baseY", y);
      g.setData("phase", i * 0.8);
      this.particles.push(g);
    }
  }

  private createPrompt(): void {
    this.promptChip = this.add.graphics().setDepth(9000).setVisible(false);
    this.promptText = this.add
      .text(0, 0, "", {
        fontFamily: this.bodyFont,
        fontSize: `${Math.round(13 * this.userFontScale)}px`,
        fontStyle: "bold",
        color: "#20302b",
      })
      .setOrigin(0.5)
      .setDepth(9001)
      .setVisible(false);
  }

  private createHud(): void {
    this.hintText = this.add
      .text(14, this.scale.height - 26, "WASD / panah · E interaksi", {
        fontFamily: this.bodyFont,
        fontSize: `${Math.round(13 * this.userFontScale)}px`,
        color: "#164a32",
        backgroundColor: "rgba(255,255,251,0.86)",
        padding: { x: 10, y: 6 },
      })
      .setScrollFactor(0)
      .setDepth(10000);

    const overlay = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x164a32, 0.42).setOrigin(0);
    const label = this.add
      .text(this.scale.width / 2, this.scale.height / 2, "Jeda — dunia dihentikan", {
        fontFamily: this.displayFont,
        fontSize: `${Math.round(26 * this.userFontScale)}px`,
        color: "#fffffb",
      })
      .setOrigin(0.5);
    this.pauseOverlay = this.add
      .container(0, 0, [overlay, label])
      .setScrollFactor(0)
      .setDepth(10001)
      .setVisible(false);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.cleanupFns.push(() => this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this));
  }

  private createInput(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    this.cursors = keyboard.createCursorKeys();
    this.keys = keyboard.addKeys("W,A,S,D,E,SPACE") as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.keyboard?.on("keydown-ESC", () => {
      gameBridge.emit(this.paused ? GAME_EVENTS.RESUME_GAME : GAME_EVENTS.PAUSE_GAME, {
        reason: "escape",
      });
    });
  }

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, VILLAGE_SIZE.width, VILLAGE_SIZE.height);
    cam.setZoom(this.computeZoom());
    this.applyCameraFollow();
  }

  private applyCameraFollow(): void {
    const cam = this.cameras.main;
    if (this.cameraFollowEnabled && this.player) {
      cam.startFollow(this.player, true, 0.1, 0.1);
      cam.setFollowOffset(0, 46);
      return;
    }
    cam.stopFollow();
  }

  private computeZoom(): number {
    const zoom = Math.min(this.scale.width / 940, this.scale.height / 640);
    return Phaser.Math.Clamp(zoom, 0.62, 1.45);
  }

  private handleResize(): void {
    this.cameras.main.setZoom(this.computeZoom());
    if (this.hintText) this.hintText.setY(this.scale.height - 26);
    const overlay = this.pauseOverlay?.list[0] as Phaser.GameObjects.Rectangle | undefined;
    if (overlay) overlay.setSize(this.scale.width, this.scale.height);
    const label = this.pauseOverlay?.list[1] as Phaser.GameObjects.Text | undefined;
    label?.setPosition(this.scale.width / 2, this.scale.height / 2);
  }

  // --- movement ----------------------------------------------------------

  private updateMovement(delta: number): void {
    if (!this.map || !this.player) return;
    const seconds = Math.min(delta, 50) / 1000;

    const left = Boolean(this.cursors?.left.isDown) || Boolean(this.keys?.A.isDown) || this.touchInput.left;
    const right = Boolean(this.cursors?.right.isDown) || Boolean(this.keys?.D.isDown) || this.touchInput.right;
    const up = Boolean(this.cursors?.up.isDown) || Boolean(this.keys?.W.isDown) || this.touchInput.up;
    const down = Boolean(this.cursors?.down.isDown) || Boolean(this.keys?.S.isDown) || this.touchInput.down;

    let vx = (right ? 1 : 0) - (left ? 1 : 0);
    let vy = (down ? 1 : 0) - (up ? 1 : 0);

    if (vx !== 0 || vy !== 0) {
      this.targetPoint = null;
    } else if (this.targetPoint) {
      const dx = this.targetPoint.x - this.player.x;
      const dy = this.targetPoint.y - this.player.y;
      const distance = Math.hypot(dx, dy);
      const hotspot = this.village?.hotspots.find((item) => item.id === this.targetPoint?.hotspotId);
      const hotspotDistance = hotspot
        ? Phaser.Math.Distance.Between(this.player.x, this.player.y - 10, hotspot.x, hotspot.y)
        : Number.POSITIVE_INFINITY;
      if (distance < 8 || hotspotDistance < INTERACT_RADIUS * 0.72) {
        this.targetPoint = null;
        if (hotspot) this.interact(hotspot);
        return;
      }
      vx = dx / distance;
      vy = dy / distance;
    }

    this.moving = vx !== 0 || vy !== 0;
    if (!this.moving) return;

    const length = Math.hypot(vx, vy);
    vx /= length;
    vy /= length;

    if (Math.abs(vx) > Math.abs(vy)) {
      this.facing = vx > 0 ? "right" : "left";
    } else {
      this.facing = vy > 0 ? "down" : "up";
    }
    this.walkPhase += seconds * 9;

    const stepX = vx * PLAYER_SPEED * seconds;
    const stepY = vy * PLAYER_SPEED * seconds;
    const nextX = this.player.x + stepX;
    const nextY = this.player.y + stepY;

    if (this.canStand(nextX, this.player.y)) this.player.x = nextX;
    if (this.canStand(this.player.x, nextY)) this.player.y = nextY;
  }

  private canStand(x: number, y: number): boolean {
    if (!this.map) return false;
    const candidates: Array<[number, number]> = [
      [x, y - 4],
      [x - PLAYER_RADIUS, y - 10],
      [x + PLAYER_RADIUS, y - 10],
      [x, y - 18],
    ];
    for (const [px, py] of candidates) {
      const grid = this.screenToGrid(px, py);
      if (grid.gx < 1 || grid.gy < 1 || grid.gx > VILLAGE_GRID.cols - 2 || grid.gy > VILLAGE_GRID.rows - 2) {
        return false;
      }
      if (this.map.blocked.has(keyOf(grid.gx, grid.gy))) return false;
      const tile = this.map.tileAt(grid.gx, grid.gy);
      if (!tile || tile.kind === "water") return false;
    }
    return true;
  }

  private screenToGrid(x: number, y: number): { gx: number; gy: number } {
    const a = (x - VILLAGE_ORIGIN.x) / (ISO.tileW / 2);
    const b = (y - VILLAGE_ORIGIN.y + PLAYER_ELEVATION) / (ISO.tileH / 2);
    return { gx: (a + b) / 2, gy: (b - a) / 2 };
  }

  // --- interaction -------------------------------------------------------

  private updateProximity(): void {
    if (!this.player || !this.village) return;
    let nearest: Hotspot | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const hotspot of this.village.hotspots) {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y - 10, hotspot.x, hotspot.y);
      if (distance < INTERACT_RADIUS && distance < nearestDistance) {
        nearest = hotspot;
        nearestDistance = distance;
      }
    }
    this.hovered = nearest;
    this.reportInteractTarget();
    this.drawHighlight();
  }

  /**
   * Publishes the nearest interactable to React only when it actually changes,
   * so the interact button can enable/disable without per-frame event traffic.
   */
  private reportInteractTarget(): void {
    const nextId = this.hovered?.id ?? null;
    if (this.reportedTargetId === nextId) return;
    this.reportedTargetId = nextId;
    if (!this.hovered) {
      gameBridge.emit(GAME_EVENTS.INTERACT_TARGET_CHANGED, {
        objectId: null,
        label: "",
        prompt: "",
        objectType: null,
      });
      return;
    }
    gameBridge.emit(GAME_EVENTS.INTERACT_TARGET_CHANGED, {
      objectId: this.hovered.id,
      label: this.hovered.label,
      prompt: this.hovered.prompt,
      objectType: this.hovered.type as InteractableType,
    });
  }

  private drawHighlight(): void {
    if (!this.highlightRing) return;
    const g = this.highlightRing;
    g.clear();
    if (!this.hovered) return;
    g.lineStyle(3, 0xffe8a3, 0.95);
    g.strokeEllipse(this.hovered.x, this.hovered.y + 12, 74, 30);
    g.lineStyle(2, 0xffffff, 0.6);
    g.strokeEllipse(this.hovered.x, this.hovered.y + 12, 94, 38);
    g.setDepth(this.hovered.y - 2);
  }

  private updatePrompt(): void {
    if (!this.promptChip || !this.promptText) return;
    if (!this.hovered || this.paused || !this.showInteractionPrompts) {
      this.promptChip.setVisible(false);
      this.promptText.setVisible(false);
      return;
    }
    const label = `E · ${this.hovered.prompt}`;
    this.promptText.setText(label).setVisible(true);
    const width = this.promptText.width + 30;
    const chipY = this.hovered.y - 74;
    this.promptChip.clear();
    isoLabelChip(this.promptChip, this.hovered.x, chipY, width, 30, 0xfff7d6, 0xe5bc50, 0.97);
    this.promptChip.setVisible(true);
    this.promptChip.setDepth(this.hovered.y + 20);
    this.promptText.setPosition(this.hovered.x, chipY).setDepth(this.hovered.y + 21);
  }

  private interact(hotspot: Hotspot | null): void {
    if (!hotspot || !this.village || this.paused) return;
    const firstVisit = !this.visited.has(hotspot.id);
    this.visited.add(hotspot.id);

    const payload: InteractablePayload = {
      objectId: hotspot.id,
      objectType: hotspot.type as InteractableType,
      label: hotspot.label,
      missionId: MISSION_ID,
      progress: { visited: this.visited.size, total: this.village.hotspots.length },
    };

    gameBridge.emit(GAME_EVENTS.PLAYER_INTERACTED, payload);
    gameBridge.emit(GAME_EVENTS.MISSION_OBJECTIVE_UPDATED, payload);

    if (firstVisit) {
      // A short spark burst confirms the discovery in the world itself.
      this.spawnSpark(hotspot.x, hotspot.y - 24);
    }

    if (hotspot.type === "clue" || hotspot.type === "knowledge" || hotspot.type === "eco") {
      gameBridge.emit(GAME_EVENTS.REQUEST_OPEN_LEARNING_PANEL, payload);
    } else if (hotspot.type === "npc" || hotspot.type === "community") {
      gameBridge.emit(GAME_EVENTS.REQUEST_OPEN_DIALOGUE, {
        objectId: hotspot.id,
        npcId: hotspot.type === "npc" ? "bu-sari" : "warga",
        label: hotspot.label,
        missionId: MISSION_ID,
      });
    }
  }

  private spawnSpark(x: number, y: number): void {
    if (this.reducedMotion) return;
    for (let i = 0; i < 8; i += 1) {
      const spark = this.add.graphics().setDepth(8000);
      spark.fillStyle(i % 2 === 0 ? ISO_COLORS.gold : ISO_COLORS.leafLight, 1);
      spark.fillCircle(0, 0, 2.4);
      spark.setPosition(x, y);
      const angle = (Math.PI * 2 * i) / 8;
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * 34,
        y: y + Math.sin(angle) * 22 - 18,
        alpha: 0,
        duration: 520,
        ease: "Cubic.easeOut",
        onComplete: () => spark.destroy(),
      });
    }
  }

  /** Clicking a hotspot walks there first instead of teleporting. */
  private walkToHotspot(hotspot: Hotspot): void {
    if (!this.player) return;
    this.targetPoint = { x: hotspot.x, y: hotspot.y + 34, hotspotId: hotspot.id };
  }

  // --- misc --------------------------------------------------------------

  private drawWaterShine(time: number): void {
    if (!this.waterShine || !this.village) return;
    const g = this.waterShine;
    g.clear();
    const t = this.reducedMotion ? 0 : time;
    for (const cell of this.village.waterCells) {
      const wave = Math.sin(t / 850 + cell.phase);
      if (wave < 0.2) continue;
      g.fillStyle(ISO_COLORS.waterFoam, 0.16 + wave * 0.3);
      g.fillEllipse(cell.x - 4 + wave * 7, cell.y - 1, 18 + wave * 6, 3);
    }
  }

  private animateParticles(time: number): void {
    if (this.reducedMotion) return;
    for (const particle of this.particles) {
      const baseX = particle.getData("baseX") as number;
      const baseY = particle.getData("baseY") as number;
      const phase = particle.getData("phase") as number;
      particle.x = baseX + Math.sin(time / 2200 + phase) * 26;
      particle.y = baseY + Math.cos(time / 1700 + phase) * 16;
      particle.setAlpha(0.35 + Math.sin(time / 900 + phase) * 0.25);
    }
  }

  private setPaused(paused: boolean): void {
    this.paused = paused;
    this.pauseOverlay?.setVisible(paused);
    this.hintText?.setVisible(!paused);
    if (paused) {
      this.targetPoint = null;
      this.hovered = null;
      this.reportInteractTarget();
    } else {
      this.reportInteractTarget();
    }
    this.moving = false;
  }

  private bindBridge(): void {
    this.cleanupFns.push(
      gameBridge.on(GAME_EVENTS.PAUSE_GAME, () => this.setPaused(true)),
      gameBridge.on(GAME_EVENTS.RESUME_GAME, () => this.setPaused(false)),
      gameBridge.on(GAME_EVENTS.SET_GAME_STATE, (payload) => {
        if (typeof payload.paused === "boolean") this.setPaused(payload.paused);
      }),
      gameBridge.on(GAME_EVENTS.SET_WORLD_PREFS, (payload) => {
        this.showInteractionPrompts = payload.interactionPrompts;
        this.cameraFollowEnabled = payload.cameraFollow;
        this.reducedMotion = payload.reducedMotion;
        this.bodyFont = payload.bodyFont;
        this.displayFont = payload.displayFont;
        this.userFontScale = payload.fontScale;
        this.promptText?.setFontFamily(this.bodyFont).setFontSize(`${Math.round(13 * this.userFontScale)}px`);
        this.hintText?.setFontFamily(this.bodyFont).setFontSize(`${Math.round(13 * this.userFontScale)}px`);
        const pauseLabel = this.pauseOverlay?.list[1] as Phaser.GameObjects.Text | undefined;
        pauseLabel?.setFontFamily(this.displayFont).setFontSize(`${Math.round(26 * this.userFontScale)}px`);
        this.applyCameraFollow();
      }),
      gameBridge.on(GAME_EVENTS.RESTART_MISSION, () => this.scene.restart()),
      gameBridge.on(GAME_EVENTS.PLAYER_INPUT, (payload) => {
        this.touchInput = {
          up: Boolean(payload.up),
          down: Boolean(payload.down),
          left: Boolean(payload.left),
          right: Boolean(payload.right),
        };
      }),
      gameBridge.on(GAME_EVENTS.REQUEST_INTERACT, () => this.interact(this.hovered)),
      gameBridge.on(GAME_EVENTS.FOCUS_HOTSPOT, (payload) => {
        const hotspot = this.village?.hotspots.find((item) => item.id === payload.objectId);
        if (hotspot) this.walkToHotspot(hotspot);
      }),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.dispose());
  }

  private dispose(): void {
    for (const fn of this.cleanupFns) fn();
    this.cleanupFns = [];
  }
}