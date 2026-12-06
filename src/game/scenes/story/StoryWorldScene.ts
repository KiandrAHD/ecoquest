import Phaser from "phaser";
import { getStoryRegionMap, type StoryBlock, type StoryRegionMap } from "@/data/story-mode/regionMaps";
import { getActiveStoryRegion, setActiveStoryRegion } from "@/game/config/storyRegionRegistry";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS, type StoryFacingPayload, type StoryInteractionPayload } from "@/game/bridge/events";
import { attachKeyboardFocusGuard } from "@/game/input/keyboardFocusGuard";
import { evaluateStoryConditions } from "@/engine/story-mode/storyConditionEvaluator";
import { useGameStore } from "@/stores/gameStore";
import {
  cameraZoomFor,
  canStandAt,
  depthFor,
  normalizeMoveInput,
  type StoryBox,
} from "./storyGeometry";

const SPEED = 190;
/** Foot collision box half-extents (world pixels). */
const FOOT_HALF_WIDTH = 10;
const FOOT_HALF_HEIGHT = 7;
const INTERACT_RADIUS = 58;
const MAX_FRAME_STEP_MS = 50;

type Facing = StoryFacingPayload;
type Interactable = StoryRegionMap["interactables"][number];

interface StorySceneData {
  regionId?: string;
  episodeId?: string;
  spawn?: { x: number; y: number; facing: Facing };
}

/**
 * Isolated orthogonal Story Mode world. Geometry is deliberately code-drawn
 * placeholder art (not Mission Mode isometric art). Collision, input, scene
 * cleanup, and bridge events stay inside the Story runtime.
 */
export class StoryWorldScene extends Phaser.Scene {
  private map!: StoryRegionMap;
  private player!: Phaser.GameObjects.Container;
  private playerArt!: Phaser.GameObjects.Graphics;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: Record<string, Phaser.Input.Keyboard.Key> | null = null;
  private touch = { x: 0, y: 0 };
  private facing: Facing = "down";
  private paused = false;
  private dialogueOpen = false;
  private interacting = false;
  private targetId: string | null = null;
  private target: Interactable | null = null;
  private seenZones = new Set<string>();
  private seenExits = new Set<string>();
  private blockers: StoryBox[] = [];
  private cleanup: Array<() => void> = [];
  private prompt: Phaser.GameObjects.Text | null = null;
  private pauseLayer: Phaser.GameObjects.Container | null = null;
  private pauseBackground: Phaser.GameObjects.Rectangle | null = null;
  private pauseLabel: Phaser.GameObjects.Text | null = null;
  private spawnOverride: { x: number; y: number; facing: Facing } | null = null;
  private restarting = false;

  constructor() {
    super({ key: SCENE_KEYS.STORY_WORLD });
  }

  init(data: StorySceneData = {}): void {
    if (data.regionId) setActiveStoryRegion(data.regionId, data.episodeId ?? "ep-prologue");
    this.spawnOverride = data.spawn ?? null;
  }

  create(): void {
    this.cleanupRun();
    this.seenZones.clear();
    this.seenExits.clear();
    this.blockers = [];
    this.paused = false;
    this.dialogueOpen = false;
    this.interacting = false;
    this.restarting = false;
    this.targetId = null;
    this.target = null;

    const active = getActiveStoryRegion();
    this.map = getStoryRegionMap(active.regionId) ?? (getStoryRegionMap("greenhaven-village") as StoryRegionMap);

    this.drawMap();
    this.createPlayer();
    this.createPrompt();
    this.createInput();
    this.bindBridge();
    this.setupCamera();

    gameBridge.emit(GAME_EVENTS.STORY_SCENE_READY, {
      regionId: this.map.regionId,
      episodeId: this.map.episodeId,
    });
    gameBridge.emit(GAME_EVENTS.STORY_REGION_CHANGED, {
      regionId: this.map.regionId,
      episodeId: this.map.episodeId,
    });

    this.cameras.main.fadeIn(220, 32, 48, 43);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupRun());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanupRun());
  }

  update(_time: number, delta: number): void {
    if (this.paused || this.restarting || this.dialogueOpen) return;
    this.move(delta);
    this.updateTarget();
    this.updateZones();
    this.updateExits();
  }

  // --- world rendering ------------------------------------------------------

  private drawMap(): void {
    const { tileSize, cols, rows, palette } = this.map;
    const ground = this.add.graphics().setDepth(-1000);
    ground.fillStyle(palette.ground, 1).fillRect(0, 0, cols * tileSize, rows * tileSize);
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        if ((x + y) % 5 !== 0) continue;
        ground
          .fillStyle(palette.groundAlt, 0.18)
          .fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      }
    }
    ground
      .fillStyle(palette.path, 0.65)
      .fillRect(0, Math.floor(rows / 2) * tileSize - tileSize, cols * tileSize, tileSize * 2);

    for (const water of this.map.water) this.drawBlock(ground, water, palette.water);
    for (const block of this.map.blockers) {
      const color =
        block.kind === "tree" ? 0x4f8f5a : block.kind === "building" ? palette.wall : 0x69645c;
      this.drawBlock(ground, block, color);
      this.blockers.push({
        x: block.x * tileSize,
        y: block.y * tileSize,
        w: block.w * tileSize,
        h: block.h * tileSize,
      });
    }

    this.renderInteractables();
    this.renderExits();
    this.renderAmbientLabel();
  }

  private drawBlock(g: Phaser.GameObjects.Graphics, block: StoryBlock, color: number): void {
    const s = this.map.tileSize;
    const x = block.x * s;
    const y = block.y * s;
    g.fillStyle(color, block.kind === "water" ? 0.88 : 1).fillRoundedRect(
      x + 2,
      y + 2,
      block.w * s - 4,
      block.h * s - 4,
      block.kind === "tree" ? 16 : 5,
    );
    if (block.kind === "water") {
      g.lineStyle(2, 0xe5fbff, 0.6).lineBetween(x + 7, y + s / 2, x + block.w * s - 7, y + s / 2);
    }
  }

  private renderInteractables(): void {
    for (const item of this.map.interactables) {
      const color = item.kind === "npc" ? 0xe0a33e : item.kind === "collect" ? 0x9a70c7 : 0x4f8fb0;
      const icon = this.add
        .circle(item.x, item.y - 10, item.kind === "npc" ? 16 : 12, color)
        .setDepth(depthFor(item.y));
      this.add
        .text(item.x, item.y - 38, item.label, {
          fontFamily: "Nunito, sans-serif",
          fontSize: "12px",
          color: "#20302b",
          backgroundColor: "#fffff0",
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(depthFor(item.y) + 0.5);
      icon
        .setInteractive({ useHandCursor: true })
        .on("pointerup", () => this.interact(item));
    }
  }

  private renderExits(): void {
    for (const exit of this.map.exits) {
      const marker = this.add
        .circle(exit.x, exit.y, 22, this.map.palette.accent, 0.45)
        .setDepth(depthFor(exit.y));
      this.tweens.add({ targets: marker, alpha: 0.85, duration: 800, yoyo: true, repeat: -1 });
      this.add
        .text(exit.x, exit.y - 34, exit.label, {
          fontFamily: "Nunito, sans-serif",
          fontSize: "12px",
          color: "#20302b",
          backgroundColor: "#fffff0",
          padding: { x: 5, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(depthFor(exit.y) + 0.5);
    }
  }

  private renderAmbientLabel(): void {
    this.add
      .text(16, 14, `${this.map.ambient} · Placeholder art`, {
        fontFamily: "Nunito, sans-serif",
        fontSize: "13px",
        color: "#20302b",
        backgroundColor: "#fffff0",
        padding: { x: 8, y: 5 },
      })
      .setScrollFactor(0)
      .setDepth(2000);
  }

  // --- player ---------------------------------------------------------------

  private createPrompt(): void {
    this.prompt = this.add
      .text(0, 0, "", {
        fontFamily: "Nunito, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#20302b",
        backgroundColor: "#fff7d6",
        padding: { x: 9, y: 5 },
      })
      .setOrigin(0.5)
      .setDepth(1900)
      .setVisible(false);
  }

  private createPlayer(): void {
    const spawn = this.resolveSpawn();
    this.facing = spawn.facing;
    this.playerArt = this.add.graphics();
    this.player = this.add.container(spawn.x, spawn.y, [this.playerArt]).setDepth(depthFor(spawn.y));
    this.drawPlayer();
  }

  private resolveSpawn(): { x: number; y: number; facing: Facing } {
    const s = this.map.tileSize;
    const checkpoint = useGameStore.getState().storyMode.checkpoint;
    const candidates: Array<{ x: number; y: number; facing: Facing }> = [];
    if (this.spawnOverride) candidates.push(this.spawnOverride);
    if (checkpoint?.regionId === this.map.regionId) candidates.push(checkpoint.playerPosition);
    candidates.push({
      x: this.map.spawn.tileX * s + s / 2,
      y: this.map.spawn.tileY * s + s / 2,
      facing: this.map.spawn.facing,
    });

    // A stale checkpoint saved inside new collision geometry must never trap
    // the player. Fall back to the authored spawn, then scan for a free tile.
    for (const candidate of candidates) {
      if (this.isFree(candidate.x, candidate.y)) return candidate;
    }
    for (let y = 1; y < this.map.rows; y += 1) {
      for (let x = 1; x < this.map.cols; x += 1) {
        const point = { x: x * s + s / 2, y: y * s + s / 2, facing: this.map.spawn.facing };
        if (this.isFree(point.x, point.y)) return point;
      }
    }
    return candidates[candidates.length - 1];
  }

  private isFree(x: number, y: number): boolean {
    return canStandAt(
      x,
      y,
      { halfWidth: FOOT_HALF_WIDTH, halfHeight: FOOT_HALF_HEIGHT },
      this.map.cols * this.map.tileSize,
      this.map.rows * this.map.tileSize,
      this.blockers,
    );
  }

  private drawPlayer(): void {
    const g = this.playerArt;
    g.clear();
    g.fillStyle(0x223f65).fillCircle(0, -10, 11);
    g.fillStyle(0xf0bb8d).fillCircle(0, -23, 8);
    g.fillStyle(0x2d6c4a).fillRect(-9, -2, 18, 13);
    g.fillStyle(0x20302b).fillRect(-9, 11, 7, 9).fillRect(2, 11, 7, 9);
    const eye = this.facing === "left" ? -3 : this.facing === "right" ? 3 : 0;
    g.fillStyle(0x20302b).fillCircle(eye, -24, 1.5);
  }

  // --- input ----------------------------------------------------------------

  private createInput(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    this.cursors = keyboard.createCursorKeys();
    this.keys = keyboard.addKeys("W,A,S,D,E") as Record<string, Phaser.Input.Keyboard.Key>;
    const onEscape = (): void => {
      gameBridge.emit(this.paused ? GAME_EVENTS.STORY_RESUME_GAME : GAME_EVENTS.STORY_PAUSE_GAME, {});
    };
    keyboard.on("keydown-ESC", onEscape);
    this.cleanup.push(
      () => keyboard.off("keydown-ESC", onEscape),
      attachKeyboardFocusGuard(keyboard),
    );
  }

  private setupCamera(): void {
    const camera = this.cameras.main;
    camera.setBounds(0, 0, this.map.cols * this.map.tileSize, this.map.rows * this.map.tileSize);
    camera.startFollow(this.player, true, 0.12, 0.12);
    this.applyViewportMetrics();

    const onResize = (gameSize: Phaser.Structs.Size): void => {
      camera.setSize(gameSize.width, gameSize.height);
      this.applyViewportMetrics(gameSize.width, gameSize.height);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    this.cleanup.push(() => this.scale.off(Phaser.Scale.Events.RESIZE, onResize));
  }

  private applyViewportMetrics(width = this.scale.width, height = this.scale.height): void {
    this.cameras.main.setZoom(cameraZoomFor(width, height));
    this.layoutPauseLayer(width, height);
  }

  // --- simulation -----------------------------------------------------------

  private move(delta: number): void {
    const keyboardX =
      Number(Boolean(this.cursors?.right.isDown || this.keys?.D.isDown)) -
      Number(Boolean(this.cursors?.left.isDown || this.keys?.A.isDown));
    const keyboardY =
      Number(Boolean(this.cursors?.down.isDown || this.keys?.S.isDown)) -
      Number(Boolean(this.cursors?.up.isDown || this.keys?.W.isDown));
    const move = normalizeMoveInput(
      this.touch.x !== 0 ? this.touch.x : keyboardX,
      this.touch.y !== 0 ? this.touch.y : keyboardY,
      this.facing,
    );

    if (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.E)) this.interact(this.target);
    if (move.facing) this.facing = move.facing;
    if (move.x === 0 && move.y === 0) return;

    const step = (Math.min(delta, MAX_FRAME_STEP_MS) / 1000) * SPEED;
    const mapWidth = this.map.cols * this.map.tileSize;
    const mapHeight = this.map.rows * this.map.tileSize;
    const footprint = { halfWidth: FOOT_HALF_WIDTH, halfHeight: FOOT_HALF_HEIGHT };

    if (canStandAt(this.player.x + move.x * step, this.player.y, footprint, mapWidth, mapHeight, this.blockers)) {
      this.player.x += move.x * step;
    }
    if (canStandAt(this.player.x, this.player.y + move.y * step, footprint, mapWidth, mapHeight, this.blockers)) {
      this.player.y += move.y * step;
    }
    this.player.setDepth(depthFor(this.player.y));
    this.drawPlayer();
  }

  private updateTarget(): void {
    const storyState = useGameStore.getState().storyMode;
    let best: Interactable | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const item of this.map.interactables) {
      if (!evaluateStoryConditions(storyState, item.conditions)) continue;
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
      if (distance <= INTERACT_RADIUS && distance < bestDistance) {
        best = item;
        bestDistance = distance;
      }
    }
    if (best?.id === this.targetId) return;

    this.target = best;
    this.targetId = best?.id ?? null;
    if (best && this.prompt) {
      this.prompt.setText(`E — ${best.prompt}`).setPosition(best.x, best.y - 65).setVisible(true);
    } else {
      this.prompt?.setVisible(false);
    }
    gameBridge.emit(
      GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED,
      best
        ? { id: best.id, label: best.label, prompt: best.prompt, kind: best.kind }
        : { id: null, label: "", prompt: "", kind: null },
    );
  }

  private interact(item: Interactable | null): void {
    if (!item || this.interacting || this.paused || this.restarting || this.dialogueOpen) return;
    const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
    if (distance > INTERACT_RADIUS + 5) return;

    this.interacting = true;
    const payload: StoryInteractionPayload = {
      id: item.id,
      objectId: item.id,
      kind: item.kind,
      characterId: item.characterId,
      dialogueId: item.dialogueId,
      collectibleId: item.collectibleId,
    };
    gameBridge.emit(GAME_EVENTS.STORY_INTERACTION_REQUESTED, payload);
    // Short lock only prevents duplicate same-frame interactions; the dialogue
    // layer owns the real "conversation open" lock.
    this.time.delayedCall(180, () => {
      this.interacting = false;
    });
  }

  private updateZones(): void {
    for (const zone of this.map.discoveryZones) {
      if (this.seenZones.has(zone.id)) continue;
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, zone.x, zone.y);
      if (distance > zone.radius) continue;
      this.seenZones.add(zone.id);
      gameBridge.emit(GAME_EVENTS.STORY_LOCATION_DISCOVERED, {
        locationId: zone.id,
        label: zone.label,
      });
    }
  }

  private updateExits(): void {
    for (const exit of this.map.exits) {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, exit.x, exit.y);
      if (distance > exit.radius) {
        this.seenExits.delete(exit.id);
        continue;
      }
      if (this.seenExits.has(exit.id)) continue;
      this.seenExits.add(exit.id);
      if (!evaluateStoryConditions(useGameStore.getState().storyMode, exit.requires)) continue;
      this.restarting = true;
      gameBridge.emit(GAME_EVENTS.STORY_EXIT_ENTERED, {
        exitId: exit.id,
        label: exit.label,
        toRegionId: exit.toRegionId,
        toEpisodeId: exit.toEpisodeId,
      });
    }
  }

  // --- pause overlay --------------------------------------------------------

  private setPaused(value: boolean): void {
    this.paused = value;
    this.touch = { x: 0, y: 0 };
    if (!this.pauseLayer) {
      this.pauseBackground = this.add.rectangle(0, 0, 1, 1, 0x20302b, 0.58).setOrigin(0);
      this.pauseLabel = this.add
        .text(0, 0, "Jeda", {
          fontFamily: "Baloo 2, sans-serif",
          fontSize: "32px",
          color: "#fffff0",
        })
        .setOrigin(0.5);
      this.pauseLayer = this.add
        .container(0, 0, [this.pauseBackground, this.pauseLabel])
        .setScrollFactor(0)
        .setDepth(2100);
      this.layoutPauseLayer();
    }
    this.pauseLayer.setVisible(value);
    if (value) {
      gameBridge.emit(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, {
        id: null,
        label: "",
        prompt: "",
        kind: null,
      });
    }
  }

  private layoutPauseLayer(width = this.scale.width, height = this.scale.height): void {
    this.pauseBackground?.setSize(width, height);
    this.pauseLabel?.setPosition(width / 2, height / 2);
  }

  // --- bridge ---------------------------------------------------------------

  private bindBridge(): void {
    this.cleanup.push(
      gameBridge.on(GAME_EVENTS.STORY_PAUSE_GAME, () => this.setPaused(true)),
      gameBridge.on(GAME_EVENTS.STORY_RESUME_GAME, () => this.setPaused(false)),
      gameBridge.on(GAME_EVENTS.STORY_DIALOGUE_OPEN, () => {
        this.dialogueOpen = true;
        this.touch = { x: 0, y: 0 };
      }),
      gameBridge.on(GAME_EVENTS.STORY_DIALOGUE_CLOSE, () => {
        this.dialogueOpen = false;
      }),
      gameBridge.on(GAME_EVENTS.STORY_REQUEST_INTERACT, () => this.interact(this.target)),
      gameBridge.on(GAME_EVENTS.PLAYER_INPUT, (payload) => {
        this.touch = {
          x:
            Number(payload.axisX) ||
            (payload.right ? 1 : 0) - (payload.left ? 1 : 0),
          y:
            Number(payload.axisY) ||
            (payload.down ? 1 : 0) - (payload.up ? 1 : 0),
        };
      }),
      gameBridge.on(GAME_EVENTS.STORY_SET_REGION, (payload) => {
        if (this.restarting && payload.regionId === this.map.regionId) return;
        this.restarting = true;
        setActiveStoryRegion(payload.regionId, payload.episodeId);
        this.scene.restart({
          regionId: payload.regionId,
          episodeId: payload.episodeId,
          spawn: payload.spawn,
        });
      }),
    );
  }

  private cleanupRun(): void {
    for (const fn of this.cleanup) fn();
    this.cleanup = [];
    this.pauseLayer = null;
    this.pauseBackground = null;
    this.pauseLabel = null;
    this.prompt = null;
  }
}