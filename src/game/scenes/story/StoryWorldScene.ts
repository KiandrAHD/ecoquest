import Phaser from "phaser";
import { getStoryRegionMap, type StoryRegionMap } from "@/data/story-mode/regionMaps";
import { getStoryCharacter } from "@/data/story-mode/characterDefinitions";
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
import {
  ensureAmbientTexture,
  ensureLeafTexture,
  ensureStoryTextures,
  type StoryTextureKeys,
} from "./storyTextures";
import { createActor, lookForCharacter, type StoryActor } from "./storyCharacterRenderer";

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

/** Nearest cardinal direction for sprite art (diagonal input maps to the dominant axis). */
function cardinalFacing(facing: Facing): Facing {
  return facing;
}

/**
 * Isolated orthogonal 2.5D Story Mode world.
 *
 * Art direction: cohesive stylized top-down 2.5D — textured ground, flowing
 * water, layered foliage with canopy overlays and drop shadows, buildings, and
 * animated characters with idle/walk cycles. All art is generated once into the
 * Phaser texture cache (no external asset pipeline, no per-frame object churn)
 * and is documented placeholder art (see `VISUAL_REDESIGN_REPORT.md`).
 *
 * Collision, input, scene cleanup and bridge events stay inside the Story
 * runtime; Mission Mode is never touched. Visual geometry is intentionally
 * separate from collision geometry: a tree's canopy is tall but its footprint
 * (and the blocker box) is the base tile only.
 */
export class StoryWorldScene extends Phaser.Scene {
  private map!: StoryRegionMap;
  private player!: Phaser.GameObjects.Container;
  private playerActor!: StoryActor;
  private npcActors: StoryActor[] = [];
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
  private ambientOverlay: Phaser.GameObjects.Image | null = null;
  private waterTiles: Phaser.GameObjects.TileSprite[] = [];
  private reducedMotion = false;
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
    this.npcActors = [];
    this.waterTiles = [];
    this.paused = false;
    this.dialogueOpen = false;
    this.interacting = false;
    this.restarting = false;
    this.targetId = null;
    this.target = null;
    this.reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const active = getActiveStoryRegion();
    this.map = getStoryRegionMap(active.regionId) ?? (getStoryRegionMap("greenhaven-village") as StoryRegionMap);

    const keys = ensureStoryTextures(this, this.map.palette);
    this.drawGround(keys);
    this.drawWater(keys);
    this.drawBlockers(keys);
    this.renderInteractables();
    this.renderExits();
    this.createPlayer();
    this.createPrompt();
    this.createAtmosphere(keys);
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

  update(time: number, delta: number): void {
    this.animate(delta);
    if (this.paused || this.restarting || this.dialogueOpen) return;
    this.move(delta);
    this.updateTarget();
    this.updateZones();
    this.updateExits();
    for (const actor of this.npcActors) actor.update(time, delta);
    this.playerActor.update(time, delta);
  }

  // --- world rendering ------------------------------------------------------

  private drawGround(keys: StoryTextureKeys): void {
    const { tileSize, cols, rows, palette } = this.map;
    const width = cols * tileSize;
    const height = rows * tileSize;
    this.add
      .tileSprite(0, 0, width, height, keys.grass[0])
      .setOrigin(0, 0)
      .setDepth(-1000);
    // A second variant at low alpha breaks up the tiling without extra objects.
    this.add
      .tileSprite(0, 0, width, height, keys.grass[1])
      .setOrigin(0, 0)
      .setAlpha(0.35)
      .setDepth(-999);

    // Central dirt path band connecting the village edges.
    const bandHeight = tileSize * 2;
    const bandY = Math.floor(rows / 2) * tileSize - tileSize;
    this.add
      .tileSprite(0, bandY, width, bandHeight, keys.path[0])
      .setOrigin(0, 0)
      .setAlpha(0.95)
      .setDepth(-995);

    // Subtle regional tint so each region reads differently.
    this.add
      .rectangle(0, 0, width, height, palette.groundAlt, 0.06)
      .setOrigin(0, 0)
      .setDepth(-994);
  }

  private drawWater(keys: StoryTextureKeys): void {
    const s = this.map.tileSize;
    for (const block of this.map.water) {
      const tile = this.add
        .tileSprite(block.x * s, block.y * s, block.w * s, block.h * s, keys.water[0])
        .setOrigin(0, 0)
        .setDepth(-990);
      // Soft shoreline where the water meets the ground.
      this.add
        .rectangle(block.x * s, block.y * s, block.w * s, 6, 0xf4eccf, 0.5)
        .setOrigin(0, 0)
        .setDepth(-989);
      this.waterTiles.push(tile);
    }
  }

  private drawBlockers(keys: StoryTextureKeys): void {
    const s = this.map.tileSize;
    const trees: Phaser.GameObjects.Image[] = [];
    for (const block of this.map.blockers) {
      const x = block.x * s;
      const y = block.y * s;
      const w = block.w * s;
      const h = block.h * s;

      // Collision geometry is always the block's base rectangle.
      this.blockers.push({ x, y, w, h });

      if (block.kind === "tree") {
        const variant = (block.x + block.y) % keys.tree.length;
        const tree = this.add
          .image(x + w / 2, y + h, keys.tree[variant])
          .setOrigin(0.5, 1)
          .setDepth(depthFor(y + h));
        trees.push(tree);
      } else if (block.kind === "building") {
        const variant = (block.x * 3 + block.y) % keys.house.length;
        this.add
          .image(x + w / 2, y + h, keys.house[variant])
          .setOrigin(0.5, 1)
          .setDepth(depthFor(y + h));
      } else if (block.kind === "rock") {
        this.add
          .image(x + w / 2, y + h, keys.rock)
          .setOrigin(0.5, 1)
          .setDepth(depthFor(y + h));
      } else {
        // wall (map border): reads as a leafy hedge.
        const hedge = this.add.graphics().setDepth(-996);
        hedge.fillStyle(this.map.palette.accent, 0.85).fillRoundedRect(x, y, w, h, 6);
        hedge.fillStyle(0x1f5233, 0.4).fillRect(x, y + h - Math.min(6, h), w, Math.min(6, h));
      }
    }

    if (!this.reducedMotion) {
      trees.forEach((tree, index) => {
        this.tweens.add({
          targets: tree,
          angle: { from: -1.4, to: 1.4 },
          duration: 2200 + (index % 4) * 260,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      });
    }
  }

  private renderInteractables(): void {
    const playerAccent = getStoryCharacter("player")?.accent ?? "#3f7a52";
    for (const item of this.map.interactables) {
      if (item.kind === "npc") {
        const accent = item.characterId ? getStoryCharacter(item.characterId)?.accent ?? playerAccent : playerAccent;
        const actor = createActor(this, item.x, item.y, lookForCharacter(item.id, accent), "down");
        this.npcActors.push(actor);
        this.bindInteractHit(actor.container, item, true);
      } else {
        const marker = this.add.graphics();
        const color = item.kind === "collect" ? 0x9a70c7 : 0x4f8fb0;
        marker.fillStyle(color, 1).fillRoundedRect(-11, -30, 22, 22, 6);
        marker.fillStyle(0xfffffb, 0.9).fillRoundedRect(-7, -26, 14, 14, 4);
        marker.fillStyle(color, 1).fillTriangle(-4, -12, 4, -12, 0, -4);
        const container = this.add.container(item.x, item.y, [marker]).setDepth(depthFor(item.y));
        if (!this.reducedMotion) {
          this.tweens.add({
            targets: container,
            y: item.y - 6,
            duration: 1100,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut",
          });
        }
        this.bindInteractHit(container, item, false);
      }

      this.add
        .text(item.x, item.y - 46, item.label, {
          fontFamily: "Nunito, sans-serif",
          fontSize: "12px",
          color: "#20302b",
          backgroundColor: "#fffff0",
          padding: { x: 5, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(depthFor(item.y) + 0.5);
    }
  }

  private bindInteractHit(
    target: Phaser.GameObjects.Container,
    item: Interactable,
    isNpc: boolean,
  ): void {
    const radius = isNpc ? 20 : 16;
    const hit = this.add
      .circle(0, isNpc ? -14 : -18, radius, 0xffffff, 0.001)
      .setInteractive({ useHandCursor: true })
      .on("pointerup", () => this.interact(item));
    target.add(hit);
  }

  private renderExits(): void {
    for (const exit of this.map.exits) {
      const marker = this.add
        .circle(exit.x, exit.y, 22, this.map.palette.accent, 0.45)
        .setDepth(depthFor(exit.y));
      if (!this.reducedMotion) {
        this.tweens.add({ targets: marker, alpha: 0.85, duration: 800, yoyo: true, repeat: -1 });
      }
      this.add
        .text(exit.x, exit.y - 40, exit.label, {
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

  private createAtmosphere(_keys: StoryTextureKeys): void {
    const camera = this.cameras.main;
    this.ambientOverlay = this.add
      .image(camera.width / 2, camera.height / 2, ensureAmbientTexture(this))
      .setScrollFactor(0)
      .setDepth(2050)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.layoutAmbient(camera.width, camera.height);

    if (this.reducedMotion) return;

    const mapWidth = this.map.cols * this.map.tileSize;
    const emitter = this.add.particles(0, 0, ensureLeafTexture(this, this.map.palette), {
      x: { min: 0, max: mapWidth },
      y: -20,
      lifespan: 9000,
      speedY: { min: 18, max: 40 },
      speedX: { min: -22, max: 22 },
      scale: { min: 0.5, max: 1 },
      alpha: { start: 0.9, end: 0 },
      rotate: { min: 0, max: 360 },
      frequency: 900,
      quantity: 1,
    });
    emitter.setDepth(2020);
  }

  private layoutAmbient(width: number, height: number): void {
    this.ambientOverlay?.setPosition(width / 2, height / 2);
    this.ambientOverlay?.setDisplaySize(width, height);
  }

  private animate(delta: number): void {
    if (this.reducedMotion) return;
    for (const tile of this.waterTiles) {
      tile.tilePositionX += delta * 0.02;
      tile.tilePositionY -= delta * 0.006;
    }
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
    const accent = getStoryCharacter("player")?.accent ?? "#3f7a52";
    this.playerActor = createActor(this, spawn.x, spawn.y, lookForCharacter("player", accent), spawn.facing);
    this.player = this.playerActor.container;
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
    this.layoutAmbient(width, height);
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
    if (move.facing) {
      this.facing = move.facing;
      this.playerActor.setFacing(cardinalFacing(move.facing));
    }
    if (move.x === 0 && move.y === 0) {
      this.playerActor.setMoving(false);
      return;
    }
    this.playerActor.setMoving(true);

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
    this.npcActors = [];
    this.waterTiles = [];
    this.pauseLayer = null;
    this.pauseBackground = null;
    this.pauseLabel = null;
    this.prompt = null;
    this.ambientOverlay = null;
  }
}
