import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import type { InteractablePayload } from "@/game/bridge/events";
import type { InteractableType } from "@/types";
import { ISO, ISO_COLORS, isoCharacter, isoLabelChip, isoToScreen, isoBlock, isoHouse, isoTree, isoFlowers, isoBench, isoInfoBoard, isoBarrels } from "@/game/art/iso";
import { keyOf, type LevelHotspot, type LevelMap, type LevelBuild } from "@/game/art/districtLayout";
import { getActiveMissionId, isMissionId, getMissionWorld } from "@/game/config/missionWorldRegistry";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { useGameStore } from "@/stores/gameStore";
import { NavigationPathRenderer, planQuestRoute, findGridPath, type QuestRoute } from "@/game/systems/navigation";
import type { GridPoint } from "@/game/systems/navigation/gridAStar";
import { WorldEffectRenderer } from "@/game/systems/world-effects/WorldEffectRenderer";
import type { WorldEffectPlacement } from "@/game/systems/world-effects/worldEffectTypes";
import type { WorldEffectDefinition } from "@/domain/types";
import type { MissionId } from "@/types";
import { nearestWalkableCell, planTapRoute } from "@/game/systems/navigation/walkability";
import { findNearestHotspot } from "@/game/systems/interaction/proximity";
import { attachKeyboardFocusGuard } from "@/game/input/keyboardFocusGuard";

const PLAYER_SPEED = 208; // world px per second
const PLAYER_ELEVATION = ISO.elevationStep;
const PLAYER_RADIUS = 9;
const INTERACT_RADIUS = 96;

const NPC_IDS: Record<string, string> = {
  "npc-bu-sari": "bu-sari",
  "market-vendor": "pedagang",
  "energy-household": "warga-energi",
  "education-teacher": "bu-guru",
  "green-ranger": "perawat-taman",
  "waste-worker": "pekerja-daur-ulang",
};

/**
 * Shared isometric mission world. One scene renders every district; the
 * mission → district mapping lives in {@link getMissionWorld}. Runtime state
 * (position, animation, camera, hovered hotspot) is owned here, while progress,
 * panels and pause live in React and cross the typed bridge.
 */
export class WorldScene extends Phaser.Scene {
  private missionId: MissionId = "save-our-river";
  private requestedMissionId: MissionId | null = null;
  private grid: { cols: number; rows: number } = { cols: 34, rows: 26 };
  private origin: { x: number; y: number } = { x: 456, y: 150 };
  private worldSize: { width: number; height: number } = { width: 1040, height: 1260 };
  private map: LevelMap | null = null;
  private village: LevelBuild | null = null;
  private player: Phaser.GameObjects.Container | null = null;
  private playerGraphics: Phaser.GameObjects.Graphics | null = null;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: Record<string, Phaser.Input.Keyboard.Key> | null = null;
  private touchInput = { up: false, down: false, left: false, right: false };
  private touchAxis = { x: 0, y: 0 };
  private facing: "up" | "down" | "left" | "right" = "down";
  private walkPhase = 0;
  private moving = false;
  private targetPoint: { waypoints: Array<{ x: number; y: number }>; hotspotId: string | null } | null = null;
  private tapMarker: Phaser.GameObjects.Graphics | null = null;
  private playerMovedAccumulator = 0;
  private tapToMoveEnabled = true;
  private readonly onGroundPointerDown = (pointer: Phaser.Input.Pointer): void => this.handleGroundTap(pointer);

  private waterShine: Phaser.GameObjects.Graphics | null = null;
  private highlightRing: Phaser.GameObjects.Graphics | null = null;
  private promptChip: Phaser.GameObjects.Graphics | null = null;
  private promptText: Phaser.GameObjects.Text | null = null;
  private pauseOverlay: Phaser.GameObjects.Container | null = null;
  private hintText: Phaser.GameObjects.Text | null = null;
  private particles: Phaser.GameObjects.Graphics[] = [];
  private hovered: LevelHotspot | null = null;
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
  private navigationRenderer: NavigationPathRenderer | null = null;
  private currentRoute: QuestRoute | null = null;
  private navigationFrame = 0;
  private lastNavTile = "";
  private effectRenderer: WorldEffectRenderer | null = null;
  private effectObjects = new Map<string, Phaser.GameObjects.Graphics>();
  private blockedInputMs = 0;
  private recoveryCooldownMs = 0;

  constructor() {
    super({ key: SCENE_KEYS.WORLD });
  }

  init(data: { missionId?: string } = {}): void {
    const candidate = data.missionId ?? getActiveMissionId();
    this.requestedMissionId = isMissionId(candidate) ? candidate : null;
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
    this.blockedInputMs = 0;
    this.recoveryCooldownMs = 0;
    this.touchInput = { up: false, down: false, left: false, right: false };
    this.touchAxis = { x: 0, y: 0 };
    this.playerMovedAccumulator = 0;

    this.reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

    const entry = getMissionWorld(this.requestedMissionId ?? getActiveMissionId());
    this.missionId = entry.missionId;
    this.grid = entry.grid;
    this.origin = entry.origin;
    this.worldSize = entry.size;

    this.map = entry.buildMap();
    const terrain = this.add.graphics().setDepth(0);
    entry.paintTerrain(terrain, this.map);

    this.waterShine = this.add.graphics().setDepth(3);
    this.village = entry.buildLevel(this, this.map);
    this.navigationRenderer = new NavigationPathRenderer(this, { reducedMotion: this.reducedMotion });

    // World consequences: hydrate every applied effect from persisted state. The
    // renderer is idempotent, so re-hydrating after each decision never doubles props.
    this.effectObjects.clear();
    this.effectRenderer = new WorldEffectRenderer(
      {
        has: (id) => this.effectObjects.has(id),
        render: (effect) => this.renderWorldEffect(effect),
      },
      this.worldEffectDefinitions(),
    );
    this.effectRenderer.hydrate(useGameStore.getState().worldState);

    this.highlightRing = this.add.graphics().setDepth(4);
    this.createHotspotZones();
    this.createTapInput();
    this.createParticles();
    this.createPlayer();
    this.updateNavigationRoute();
    this.createPrompt();
    this.createHud();
    this.createInput();
    this.setupCamera();
    this.bindBridge();

    gameBridge.emit(GAME_EVENTS.MISSION_SCENE_READY, {
      missionId: this.missionId,
      districtId: entry.districtId,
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
      const tile = this.screenToGrid(this.player.x, this.player.y);
      const tileKey = `${Math.round(tile.gx)},${Math.round(tile.gy)}`;
      if (tileKey !== this.lastNavTile) {
        this.lastNavTile = tileKey;
        this.updateNavigationRoute();
      }
      if (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.E)) {
        this.interact(this.hovered);
      }
    }

    this.updatePrompt();
    this.drawPlayer();
    this.player.setDepth(this.player.y + 1);
    this.highlightRing?.setAlpha(0.55 + Math.sin(time / 380) * 0.3);
    this.animateParticles(time);
    // Animasi jalur berhenti saat pause; posisi dunia tetap tidak berubah.
    if (!this.paused) this.navigationRenderer?.render(this.currentRoute, time);
  }

  private updateNavigationRoute(): void {
    if (!this.map || !this.village || !this.player) return;
    const definition = getMissionDefinition(this.missionId);
    if (!definition) return;
    const progress = useGameStore.getState().progression.missions[this.missionId];
    const map = this.map;
    const { cols, rows } = this.grid;
    // A* reads exact same geometry as collision, spawn, and recovery.
    const isWalkable = (point: GridPoint): boolean => map.isWalkable(point.x, point.y);
    const options = { width: cols, height: rows, allowDiagonal: false, isWalkable };
    const rawStart = this.screenToGrid(this.player.x, this.player.y);
    const start: GridPoint = { x: Math.round(rawStart.gx), y: Math.round(rawStart.gy) };
    this.currentRoute = planQuestRoute({
      definition,
      progress,
      hotspots: this.village.hotspots.map((hotspot) => ({
        id: hotspot.id,
        label: hotspot.label,
        x: hotspot.x,
        y: hotspot.y,
        radius: hotspot.radius,
      })),
      start,
      findPath: (from, to) => findGridPath(from, to, options),
      toScreen: (point) => isoToScreen(point.x, point.y, this.origin),
      toGrid: (x, y) => {
        const grid = this.screenToGrid(x, y);
        return { x: Math.round(grid.gx), y: Math.round(grid.gy) };
      },
      isWalkable,
      bounds: this.grid,
    });
    this.navigationRenderer?.render(this.currentRoute, this.navigationFrame++);
    gameBridge.emit(GAME_EVENTS.NAVIGATION_UPDATED, this.currentRoute
      ? {
          objectiveId: this.currentRoute.objectiveId,
          hotspotId: this.currentRoute.hotspotId,
          state: this.currentRoute.state,
          distanceTiles: this.currentRoute.distanceTiles,
        }
      : {
          objectiveId: null,
          hotspotId: null,
          state: "missing-hotspot",
          distanceTiles: 0,
        });
  }

  // --- world consequences -------------------------------------------------

  private worldEffectDefinitions(): ReadonlyMap<string, WorldEffectDefinition> {
    const definition = getMissionDefinition(this.missionId);
    const map = new Map<string, WorldEffectDefinition>();
    for (const decision of definition?.decisions ?? []) {
      for (const effect of decision.worldEffects ?? []) map.set(effect.id, effect);
    }
    return map;
  }

  /** Draws one applied consequence at its stable anchor and blocks its footprint. */
  private renderWorldEffect(effect: WorldEffectPlacement): void {
    const anchor = effect.collisionAnchor;
    const point = isoToScreen(anchor.x, anchor.y, this.origin);
    const g = this.add.graphics().setDepth(point.y + 1);

    switch (effect.kind) {
      case "structure": {
        isoBlock(g, point.x, point.y, ISO_COLORS.grassHigh, 12);
        if (effect.assetKey === "solar-farm") {
          g.fillStyle(ISO_COLORS.waterDeep, 0.9);
          g.fillRect(point.x - 34, point.y - 34, 30, 18);
          g.fillRect(point.x + 4, point.y - 34, 30, 18);
          g.lineStyle(2, ISO_COLORS.paper, 0.7);
          g.strokeRect(point.x - 34, point.y - 34, 30, 18);
          g.strokeRect(point.x + 4, point.y - 34, 30, 18);
        } else {
          isoHouse(g, point.x, point.y - 6, {
            roofStyle: "flat",
            wall: ISO_COLORS.wallCream,
            roof: effect.assetKey === "compost-hub" ? ISO_COLORS.leafLight : ISO_COLORS.roofTerracotta,
          });
        }
        break;
      }
      case "cleanup": {
        isoTree(g, point.x - 18, point.y - 6, 0.8);
        isoFlowers(g, point.x + 10, point.y, 3);
        isoBench(g, point.x + 22, point.y + 4, 0.8);
        break;
      }
      case "vegetation": {
        isoTree(g, point.x, point.y - 4, 1);
        isoFlowers(g, point.x - 20, point.y + 4, 5);
        break;
      }
      case "signage": {
        isoInfoBoard(g, point.x, point.y - 4, 1);
        break;
      }
      case "npc-reaction": {
        isoBarrels(g, point.x, point.y, 0.8);
        break;
      }
    }

    // The consequence is physical: its footprint joins the collision set.
    for (let y = Math.round(anchor.y); y < Math.round(anchor.y + anchor.height); y += 1) {
      for (let x = Math.round(anchor.x); x < Math.round(anchor.x + anchor.width); x += 1) {
        this.map?.blocked.add(keyOf(x, y));
      }
    }
    this.effectObjects.set(effect.id, g);
  }

  // --- setup -------------------------------------------------------------

  private createPlayer(): void {
    if (!this.village || !this.map) return;
    const spawnGrid = this.screenToGrid(this.village.spawn.x, this.village.spawn.y);
    const safe = nearestWalkableCell(this.map, spawnGrid.gx, spawnGrid.gy, 8, 2);
    const spawn = safe ? isoToScreen(safe.x, safe.y, this.origin, PLAYER_ELEVATION) : this.village.spawn;
    if (!safe) console.warn(`[WorldScene] spawn tidak aman untuk ${this.missionId}`);
    this.playerGraphics = this.add.graphics();
    this.player = this.add.container(spawn.x, spawn.y, [this.playerGraphics]);
    this.player.setDepth(spawn.y + 1);

    // Validated spawn: never start the mission wedged inside collision.
    if (!this.canStand(spawn.x, spawn.y)) {
      const rescue = nearestWalkableCell(this.map, spawnGrid.gx, spawnGrid.gy, 12, 0, (gx, gy) => {
        const point = isoToScreen(gx, gy, this.origin, PLAYER_ELEVATION);
        return this.canStand(point.x, point.y);
      });
      if (rescue) {
        const point = isoToScreen(rescue.x, rescue.y, this.origin, PLAYER_ELEVATION);
        this.player.setPosition(point.x, point.y);
        this.player.setDepth(point.y + 1);
        console.warn(`[WorldScene] spawn dipindahkan: ${this.missionId} -> ${rescue.x},${rescue.y}`);
      } else {
        console.warn(`[WorldScene] spawn tidak dapat divalidasi: ${this.missionId}`);
      }
    }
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

  /**
   * Tap-to-move on empty ground. Reuses the same A* and the same `targetPoint`
   * the click-to-hotspot path uses, so there is exactly one auto-walk system.
   * Taps that hit a hotspot zone are ignored here — the zone already owns its
   * walk-and-interact behaviour — which prevents double routing.
   */
  private createTapInput(): void {
    this.tapMarker = this.add.graphics().setDepth(2.2).setVisible(false);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onGroundPointerDown);
    this.cleanupFns.push(() => this.input.off(Phaser.Input.Events.POINTER_DOWN, this.onGroundPointerDown));
  }

  private handleGroundTap(pointer: Phaser.Input.Pointer): void {
    if (this.paused || !this.map || !this.player || !this.tapToMoveEnabled) return;
    if (pointer.rightButtonDown()) return;
    // A tap that lands on an interactive object (hotspot zone / marker) belongs
    // to that object, not to tap-to-move.
    if (this.input.hitTestPointer(pointer).length > 0) return;

    const grid = this.screenToGrid(pointer.worldX, pointer.worldY);
    const safe = nearestWalkableCell(this.map, grid.gx, grid.gy, 10, 0, (gx, gy) => {
      const point = isoToScreen(gx, gy, this.origin, PLAYER_ELEVATION);
      return this.canStand(point.x, point.y);
    });
    if (!safe) {
      this.showHint("Lokasi itu tidak bisa dijangkau");
      this.drawTapMarker(pointer.worldX, pointer.worldY, false);
      return;
    }

    const toScreen = (point: GridPoint) => isoToScreen(point.x, point.y, this.origin, PLAYER_ELEVATION);
    const rawStart = this.screenToGrid(this.player.x, this.player.y);
    let start: GridPoint = { x: Math.round(rawStart.gx), y: Math.round(rawStart.gy) };
    if (!this.map.isWalkable(start.x, start.y)) {
      const safeStart = nearestWalkableCell(this.map, start.x, start.y, 8);
      if (safeStart) start = safeStart;
    }
    const route = planTapRoute(this.map, start, safe, this.grid.cols, this.grid.rows);
    if (!route) {
      this.showHint("Lokasi itu tidak bisa dijangkau");
      this.drawTapMarker(pointer.worldX, pointer.worldY, false);
      return;
    }
    if (route.length === 0) {
      // Already standing on the tapped cell: confirm the tap, walk nowhere.
      const here = toScreen(safe);
      this.drawTapMarker(here.x, here.y, true);
      return;
    }
    const waypoints = route.map(toScreen);
    this.targetPoint = { waypoints, hotspotId: null };
    const destination = waypoints[waypoints.length - 1];
    this.drawTapMarker(destination.x, destination.y, true);
  }

  private drawTapMarker(x: number, y: number, valid: boolean): void {
    const g = this.tapMarker;
    if (!g) return;
    g.clear();
    const color = valid ? ISO_COLORS.gold : 0xd96a4a;
    g.lineStyle(3, color, 0.95);
    g.strokeEllipse(x, y + 8, 46, 22);
    g.lineStyle(2, color, 0.55);
    g.strokeEllipse(x, y + 8, 64, 30);
    g.fillStyle(color, valid ? 0.9 : 0.7);
    g.fillCircle(x, y - 8, 5);
    g.setVisible(true);
  }

  private clearTapMarker(): void {
    this.tapMarker?.clear();
    this.tapMarker?.setVisible(false);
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
    keyboard.on("keydown-ESC", () => {
      gameBridge.emit(this.paused ? GAME_EVENTS.RESUME_GAME : GAME_EVENTS.PAUSE_GAME, {
        reason: "escape",
      });
    });
    // Typing in the journal/reflection must not be swallowed by Phaser's key
    // captures (W, A, S, D, E, Space, arrows). See keyboardFocusGuard.
    this.cleanupFns.push(attachKeyboardFocusGuard(keyboard));
  }

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.worldSize.width, this.worldSize.height);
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

    // One movement system, two input shapes: an analog vector when the joystick
    // is active, otherwise the digital booleans from keyboard/D-pad. Only one of
    // them is ever non-zero at a time, so nothing double-counts.
    const analogX = this.touchAxis.x;
    const analogY = this.touchAxis.y;
    const hasAnalog = Math.abs(analogX) > 0.0001 || Math.abs(analogY) > 0.0001;

    let vx = hasAnalog ? analogX : (right ? 1 : 0) - (left ? 1 : 0);
    let vy = hasAnalog ? analogY : (down ? 1 : 0) - (up ? 1 : 0);

    if (vx !== 0 || vy !== 0) {
      this.targetPoint = null;
      this.clearTapMarker();
    } else if (this.targetPoint) {
      const waypoint = this.targetPoint.waypoints[0];
      const hotspot = this.village?.hotspots.find((item) => item.id === this.targetPoint?.hotspotId);
      const hotspotDistance = hotspot
        ? Phaser.Math.Distance.Between(this.player.x, this.player.y - 10, hotspot.x, hotspot.y)
        : Number.POSITIVE_INFINITY;
      const arrivalRange = (hotspot && hotspot.radius > 0 ? hotspot.radius : INTERACT_RADIUS) * 0.72;
      if (!waypoint) {
        this.targetPoint = null;
      } else {
        const dx = waypoint.x - this.player.x;
        const dy = waypoint.y - this.player.y;
        const distance = Math.hypot(dx, dy);
        const isFinalWaypoint = this.targetPoint.waypoints.length === 1;
        if ((isFinalWaypoint && distance < 8) || hotspotDistance < arrivalRange) {
          this.targetPoint = null;
          this.clearTapMarker();
          if (hotspot) this.interact(hotspot);
          return;
        }
        if (!isFinalWaypoint && distance < 12) {
          // Reached an intermediate cell center; head for the next one now.
          this.targetPoint.waypoints.shift();
          const next = this.targetPoint.waypoints[0];
          if (next) {
            const ndx = next.x - this.player.x;
            const ndy = next.y - this.player.y;
            const nd = Math.hypot(ndx, ndy);
            if (nd > 0) {
              vx = ndx / nd;
              vy = ndy / nd;
            }
          }
        } else {
          vx = dx / distance;
          vy = dy / distance;
        }
      }
    }

    this.moving = vx !== 0 || vy !== 0;
    // Recovery cooldown ticks down even while standing still, so a recovery at
    // the edge of a corridor cannot immediately re-trigger on the next tap.
    this.recoveryCooldownMs = Math.max(0, this.recoveryCooldownMs - Math.min(delta, 50));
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
    const beforeX = this.player.x;
    const beforeY = this.player.y;

    // Axis separation preserves sliding around corners; no diagonal tunnelling.
    if (this.canStand(nextX, this.player.y)) this.player.x = nextX;
    if (this.canStand(this.player.x, nextY)) this.player.y = nextY;

    const moved = Math.hypot(this.player.x - beforeX, this.player.y - beforeY);
    if (moved < 0.5) this.blockedInputMs += Math.min(delta, 50);
    else this.blockedInputMs = 0;
    if (this.blockedInputMs >= 900 && this.recoveryCooldownMs === 0) this.recoverFromStuck();

    // Throttled movement signal: tutorials/telemetry only need "did the player
    // actually move", so this fires after a small accumulated distance instead
    // of every frame.
    if (moved >= 0.5) {
      this.playerMovedAccumulator += moved;
      if (this.playerMovedAccumulator >= 48) {
        this.playerMovedAccumulator = 0;
        gameBridge.emit(GAME_EVENTS.PLAYER_MOVED, { x: this.player.x, y: this.player.y, moving: true });
      }
    }
  }

  private recoverFromStuck(): void {
    // Recovery must also run while auto-walking: a straight line to a hotspot
    // can wedge against a prop, and cancelling the walk here is what unsticks
    // the player instead of freezing the scene on a permanent blocked state.
    if (!this.map || !this.player || this.paused) return;
    const grid = this.screenToGrid(this.player.x, this.player.y);
    const safe = nearestWalkableCell(this.map, grid.gx, grid.gy, 8);
    this.blockedInputMs = 0;
    this.recoveryCooldownMs = 1800;
    this.touchInput = { up: false, down: false, left: false, right: false };
    if (!safe) {
      console.warn(`[WorldScene] recovery gagal: ${this.missionId}`);
      return;
    }
    const point = isoToScreen(safe.x, safe.y, this.origin, PLAYER_ELEVATION);
    this.player.setPosition(point.x, point.y);
    this.targetPoint = null;
    this.clearTapMarker();
    this.updateNavigationRoute();
    console.warn(`[WorldScene] player recovery: ${this.missionId} -> ${safe.x},${safe.y}`);
    this.hintText?.setText("Posisi diamankan · coba jalan lagi");
    this.time.delayedCall(1800, () => this.hintText?.setText("WASD / panah · E interaksi"));
  }

  private canStand(x: number, y: number): boolean {
    if (!this.map) return false;
    // Footprint only (feet + a small radius around them). The character head is
    // 18px tall in screen space but props rise higher; including it wedged the
    // player against buildings when the visual body overlapped a blocked tile.
    const candidates: Array<[number, number]> = [
      [x, y - 4],
      [x - PLAYER_RADIUS, y - 10],
      [x + PLAYER_RADIUS, y - 10],
    ];
    return candidates.every(([px, py]) => {
      const grid = this.screenToGrid(px, py);
      return this.map?.isWalkable(grid.gx, grid.gy) === true;
    });
  }

  private screenToGrid(x: number, y: number): { gx: number; gy: number } {
    const a = (x - this.origin.x) / (ISO.tileW / 2);
    const b = (y - this.origin.y + PLAYER_ELEVATION) / (ISO.tileH / 2);
    return { gx: (a + b) / 2, gy: (b - a) / 2 };
  }

  // --- interaction -------------------------------------------------------

  private updateProximity(): void {
    if (!this.player || !this.village) return;
    // Satu sumber kebenaran untuk jarak/radius: hotspot terdekat yang valid.
    this.hovered = findNearestHotspot(this.player.x, this.player.y, this.village.hotspots);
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

  private interact(hotspot: LevelHotspot | null): void {
    if (this.paused || !this.village) return;
    // Tombol E tidak pernah diam-diam diabaikan: tanpa hotspot dalam radius,
    // pemain diberi petunjuk, dan dev mode mencatat diagnostiknya.
    if (!hotspot) {
      this.showHint("Dekati objek investigasi dulu, lalu tekan E");
      if (import.meta.env.DEV) {
        console.warn(`[WorldScene] E ditekan tanpa hotspot dalam radius (${this.missionId})`);
      }
      return;
    }
    const firstVisit = !this.visited.has(hotspot.id);
    this.visited.add(hotspot.id);

    const payload: InteractablePayload = {
      objectId: hotspot.id,
      objectType: hotspot.type as InteractableType,
      label: hotspot.label,
      missionId: this.missionId,
      progress: { visited: this.visited.size, total: this.village.hotspots.length },
    };

    gameBridge.emit(GAME_EVENTS.PLAYER_INTERACTED, payload);
    gameBridge.emit(GAME_EVENTS.MISSION_OBJECTIVE_UPDATED, payload);

    if (firstVisit) {
      // A short spark burst confirms the discovery in the world itself.
      this.spawnSpark(hotspot.x, hotspot.y - 24);
      if (hotspot.type === "clue" || hotspot.type === "knowledge") {
        this.showHint(`${hotspot.label} tercatat · progres diperbarui`);
      }
    }

    if (hotspot.type === "clue" || hotspot.type === "knowledge" || hotspot.type === "eco") {
      gameBridge.emit(GAME_EVENTS.REQUEST_OPEN_LEARNING_PANEL, payload);
    } else if (hotspot.type === "npc" || hotspot.type === "community") {
      gameBridge.emit(GAME_EVENTS.REQUEST_OPEN_DIALOGUE, {
        objectId: hotspot.id,
        npcId: hotspot.type === "npc" ? NPC_IDS[hotspot.id] ?? "warga" : "warga",
        label: hotspot.label,
        missionId: this.missionId,
      });
    }
  }

  /** Pesan sementara di hint HUD; kembali ke petunjuk kontrol setelah jeda. */
  private showHint(message: string, restoreAfterMs = 2200): void {
    if (!this.hintText) return;
    this.hintText.setText(message);
    this.time.delayedCall(restoreAfterMs, () => this.hintText?.setText("WASD / panah · E interaksi"));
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
  private walkToHotspot(hotspot: LevelHotspot): void {
    if (!this.player || !this.map) return;
    this.clearTapMarker();
    const grid = this.screenToGrid(hotspot.x, hotspot.y + 34);
    // The authored "stand here" point may sit inside a prop footprint. Resolve
    // it to the nearest cell whose full player footprint is actually free, so
    // auto-walk never steers into collision.
    const safe = nearestWalkableCell(this.map, grid.gx, grid.gy, 8, 0, (gx, gy) => {
      const point = isoToScreen(gx, gy, this.origin, PLAYER_ELEVATION);
      return this.canStand(point.x, point.y);
    });
    if (!safe) return;

    const toScreen = (point: GridPoint) => isoToScreen(point.x, point.y, this.origin, PLAYER_ELEVATION);
    const rawStart = this.screenToGrid(this.player.x, this.player.y);
    let start: GridPoint = { x: Math.round(rawStart.gx), y: Math.round(rawStart.gy) };
    if (!this.map.isWalkable(start.x, start.y)) {
      const safeStart = nearestWalkableCell(this.map, start.x, start.y, 8);
      if (!safeStart) {
        this.targetPoint = { waypoints: [toScreen(safe)], hotspotId: hotspot.id };
        return;
      }
      start = safeStart;
    }

    const { cols, rows } = this.grid;
    const path = findGridPath(start, safe, {
      width: cols,
      height: rows,
      allowDiagonal: false,
      isWalkable: (point) => this.map?.isWalkable(point.x, point.y) === true,
    });
    // Follow the A* route cell-by-cell instead of bee-lining: the straight
    // line to a hotspot wedges against props (e.g. the solar panel rows),
    // while the grid path is guaranteed walkable end to end.
    const waypoints = path && path.length > 1 ? path.slice(1).map(toScreen) : [toScreen(safe)];
    this.targetPoint = { waypoints, hotspotId: hotspot.id };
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
      this.clearTapMarker();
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
        this.tapToMoveEnabled = payload.tapToMove ?? true;
        if (!this.tapToMoveEnabled) this.clearTapMarker();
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
        this.touchAxis = { x: Number(payload.axisX) || 0, y: Number(payload.axisY) || 0 };
        // Any manual input cancels auto-walk and its marker.
        if (this.touchInput.up || this.touchInput.down || this.touchInput.left || this.touchInput.right
          || this.touchAxis.x !== 0 || this.touchAxis.y !== 0) {
          this.targetPoint = null;
          this.clearTapMarker();
        }
      }),
      gameBridge.on(GAME_EVENTS.REQUEST_INTERACT, () => this.interact(this.hovered)),
      gameBridge.on(GAME_EVENTS.FOCUS_HOTSPOT, (payload) => {
        const hotspot = this.village?.hotspots.find((item) => item.id === payload.objectId);
        if (hotspot) this.walkToHotspot(hotspot);
      }),
    );

    // Re-plan guidance whenever mission progress changes (discovery, decision,
    // completion) and hydrate new world consequences as decisions apply.
    let lastProgression = useGameStore.getState().progression;
    let lastWorldState = useGameStore.getState().worldState;
    this.cleanupFns.push(
      useGameStore.subscribe((state) => {
        if (state.progression !== lastProgression) {
          lastProgression = state.progression;
          this.updateNavigationRoute();
        }
        if (state.worldState !== lastWorldState) {
          lastWorldState = state.worldState;
          this.effectRenderer?.hydrate(state.worldState);
        }
      }),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.dispose());
  }

  private dispose(): void {
    for (const fn of this.cleanupFns) fn();
    this.cleanupFns = [];
    this.navigationRenderer?.destroy();
    this.navigationRenderer = null;
    this.currentRoute = null;
    for (const graphics of this.effectObjects.values()) graphics.destroy();
    this.effectObjects.clear();
    this.effectRenderer = null;
  }
}