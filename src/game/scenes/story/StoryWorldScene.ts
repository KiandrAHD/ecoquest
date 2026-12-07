import Phaser from "phaser";
import { getStoryRegionMap, type StoryRegionMap } from "@/data/story-mode/regionMaps";
import { getStoryRegion } from "@/data/story-mode/regionDefinitions";
import type { StoryModeState } from "@/domain/story-mode/storyTypes";
import { getStoryCharacter } from "@/data/story-mode/characterDefinitions";
import { getActiveStoryRegion, setActiveStoryRegion } from "@/game/config/storyRegionRegistry";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { gameBridge } from "@/game/bridge/eventBridge";
import {
  GAME_EVENTS,
  type StoryFacingPayload,
  type StoryInteractTargetPayload,
  type StoryInteractionPayload,
  type StorySetNavTargetPayload,
} from "@/game/bridge/events";
import { attachKeyboardFocusGuard } from "@/game/input/keyboardFocusGuard";
import { evaluateStoryConditions } from "@/engine/story-mode/storyConditionEvaluator";
import { validateStoryExit } from "@/data/story-mode/regionProgression";
import {
  selectStoryObjective,
  evaluateNavTargetAcceptance,
} from "@/features/story-mode/storyNavigation";
import { resolveObjectiveWorldTarget } from "@/features/story-mode/storyGuidance";
import { useGameStore } from "@/stores/gameStore";
import { resolveStoryWorldEffect } from "@/engine/story-mode/worldEffectMapping";
import {
  cameraZoomFor,
  canStandAt,
  depthFor,
  normalizeMoveInput,
  createStoryStaminaState,
  stepStoryStamina,
  STORY_SPRINT_CONFIG,
  type StoryBox,
  type StoryStaminaState,
} from "./storyGeometry";
import {
  ensureAmbientTexture,
  ensureLeafTexture,
  ensureStoryTextures,
  storyTextureSignature,
  type StoryTextureKeys,
} from "./storyTextures";
import {
  ensureStoryPropTextures,
  propScalesWithSpan,
  storyPropTextureSize,
} from "./storyPropTextures";
import { STORY_PLAYER_FOOTPRINT, storyBridgePixels, storyCollisionPixels } from "@/data/story-mode/storyMapCollision";
import { createActor, lookForCharacter, type StoryActor } from "./storyCharacterRenderer";
import { collisionDebugEnabled, STORY_DEBUG_KEY } from "./collisionDebug";
import { drawCollisionDebugOverlay } from "./collisionDebugOverlay";

const SPEED = 190;
/** Foot collision box half-extents (world pixels). */
const FOOT_HALF_WIDTH = STORY_PLAYER_FOOTPRINT.halfWidth;
const FOOT_HALF_HEIGHT = STORY_PLAYER_FOOTPRINT.halfHeight;
/** NPC wander footprint (slightly smaller than the player's). */
const NPC_FOOT = { halfWidth: 9, halfHeight: 7 };
const INTERACT_RADIUS = 58;
const MAX_FRAME_STEP_MS = 50;
/** NPCs never roam further than this from their authored post. */
const NPC_WANDER_RADIUS = 40;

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
  private sprintHeld = false;
  private stamina: StoryStaminaState = createStoryStaminaState();
  private lastStaminaReport = -1;
  private facing: Facing = "down";
  private paused = false;
  private dialogueOpen = false;
  private interacting = false;
  private targetId: string | null = null;
  private target: Interactable | null = null;
  /** Exit in range with its requirements met; travels on E. */
  private targetExit: StoryRegionMap["exits"][number] | null = null;
  /** Locked exit in range (no travel) — surfaced to the HUD as an explanation. */
  private nearbyLockedExit: StoryRegionMap["exits"][number] | null = null;
  /** Last locked exit reported to React, so the HUD hint only changes on transition. */
  private lastLockedExitId: string | null = null;
  /** Validated ({@link validateStoryExit}) exits for this map, computed once. */
  private validExits: StoryRegionMap["exits"] = [];
  private seenZones = new Set<string>();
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
  private propKeys: Record<string, string> = {};
  private navMarker: Phaser.GameObjects.Container | null = null;
  private navTargetId: string | null = null;
  private navObjectiveId: string | null = null;
  private navRegionId: string | null = null;
  private navRevision = 0;
  private navRoute: Phaser.GameObjects.Graphics | null = null;
  private debugLayer: Phaser.GameObjects.Graphics | null = null;
  private debugVisible = false;
  private lastTileX = Number.NaN;
  private lastTileY = Number.NaN;
  private lastFacing: Facing | null = null;
  private npcAmbients: Array<{
    actor: StoryActor;
    item: Interactable;
    homeX: number;
    homeY: number;
    targetX: number;
    targetY: number;
    waitUntil: number;
  }> = [];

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
    this.blockers = [];
    this.npcActors = [];
    this.npcAmbients = [];
    this.waterTiles = [];
    this.paused = false;
    this.dialogueOpen = false;
    this.interacting = false;
    this.restarting = false;
    this.sprintHeld = false;
    this.stamina = createStoryStaminaState();
    this.lastStaminaReport = -1;
    this.targetId = null;
    this.target = null;
    this.targetExit = null;
    this.nearbyLockedExit = null;
    this.lastLockedExitId = null;
    // Navigation visuals belong to the previous scene instance only. Destroy
    // (not just null) so a reused scene object can never keep drawing them.
    this.destroyNavVisuals();
    this.navRevision = 0;
    // Collision debug is developer-only and never restored from stale state.
    this.resetDebugOverlay();
    this.lastTileX = Number.NaN;
    this.lastTileY = Number.NaN;
    this.lastFacing = null;
    this.reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const active = getActiveStoryRegion();
    this.map = getStoryRegionMap(active.regionId) ?? (getStoryRegionMap("greenhaven-village") as StoryRegionMap);

    const keys = ensureStoryTextures(this, this.map.palette);
    this.propKeys = ensureStoryPropTextures(this, this.map.palette, storyTextureSignature(this.map.palette));
    // One authoritative collider set for movement, NPCs, debug overlay and A*.
    this.blockers = storyCollisionPixels(this.map);
    this.drawGround(keys);
    this.drawPaths(keys);
    this.drawWater(keys);
    this.drawProps();
    this.drawBlockers(keys);
    this.renderInteractables();
    this.validExits = this.map.exits.filter((exit) => validateStoryExit(exit, this.map).valid);
    this.renderExits();
    this.drawWorldEffectSign();
    this.createPlayer();
    this.createPrompt();
    this.createAtmosphere(keys);
    this.createInput();
    this.bindBridge();
    this.setupCamera();
    this.bindNavigation();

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
    const frozen = this.paused || this.restarting || this.dialogueOpen;
    // Actors keep breathing while the world is paused/dialogue is open, but no
    // one moves and no gameplay trigger fires.
    for (const actor of this.npcActors) actor.update(time, delta, this.reducedMotion);
    this.playerActor.update(time, delta, this.reducedMotion);
    if (frozen) return;
    this.move(delta);
    this.updateTarget();
    this.updateZones();
    this.updateExits();
    this.updateNpcs(time, delta);
    this.reportPlayerMoved();
  }

  /** Emits position only when the player changes tile or facing (throttled). */
  private reportPlayerMoved(): void {
    const tileX = Math.floor(this.player.x / this.map.tileSize);
    const tileY = Math.floor(this.player.y / this.map.tileSize);
    if (tileX === this.lastTileX && tileY === this.lastTileY && this.facing === this.lastFacing) return;
    this.lastTileX = tileX;
    this.lastTileY = tileY;
    this.lastFacing = this.facing;
    gameBridge.emit(GAME_EVENTS.STORY_PLAYER_MOVED, {
      x: this.player.x,
      y: this.player.y,
      facing: this.facing,
      tileX,
      tileY,
    });
  }

  /**
   * Ambient NPC life: idle look-around plus short strolls near a home point.
   * Wander is bounded by `NPC_WANDER_RADIUS`, reuses the player's walkability
   * rules, avoids the player and other NPCs, and stops during dialogue/pause
   * (the caller freezes the update loop). Interaction always resolves against
   * the actor's live position, never the authored map coordinate.
   */
  private updateNpcs(time: number, delta: number): void {
    const s = this.map.tileSize;
    const mapW = this.map.cols * s;
    const mapH = this.map.rows * s;
    const cardinals: Facing[] = ["down", "left", "up", "right"];
    for (const npc of this.npcAmbients) {
      const { actor } = npc;
      if (actor.moving) {
        const dx = npc.targetX - actor.container.x;
        const dy = npc.targetY - actor.container.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 2) {
          actor.setMoving(false);
          npc.waitUntil = time + Phaser.Math.Between(1800, 4600);
          continue;
        }
        const step = (Math.min(delta, MAX_FRAME_STEP_MS) / 1000) * 42;
        const nx = actor.container.x + (dx / dist) * step;
        const ny = actor.container.y + (dy / dist) * step;
        actor.setFacing(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
        if (
          Math.hypot(nx - npc.homeX, ny - npc.homeY) <= NPC_WANDER_RADIUS &&
          this.isFreeForNpc(nx, ny, mapW, mapH) &&
          !this.nearPlayer(nx, ny, 34)
        ) {
          actor.setPosition(nx, ny);
        } else {
          actor.setMoving(false);
          npc.waitUntil = time + Phaser.Math.Between(1400, 3200);
        }
        continue;
      }
      if (time < npc.waitUntil) continue;
      // Reduced motion keeps only look-around; never strolls.
      if (this.reducedMotion || Math.random() < 0.55) {
        actor.setFacing(cardinals[Phaser.Math.Between(0, 3)]);
        npc.waitUntil = time + Phaser.Math.Between(1800, 3800);
        continue;
      }
      const angle = Math.random() * Math.PI * 2;
      const radius = 12 + Math.random() * (NPC_WANDER_RADIUS - 14);
      const tx = npc.homeX + Math.cos(angle) * radius;
      const ty = npc.homeY + Math.sin(angle) * radius;
      if (this.isFreeForNpc(tx, ty, mapW, mapH) && !this.nearPlayer(tx, ty, 40)) {
        npc.targetX = tx;
        npc.targetY = ty;
        actor.setMoving(true);
      } else {
        actor.setFacing(cardinals[Phaser.Math.Between(0, 3)]);
        npc.waitUntil = time + Phaser.Math.Between(1500, 3200);
      }
    }
  }

  private isFreeForNpc(x: number, y: number, mapW: number, mapH: number): boolean {
    return canStandAt(x, y, NPC_FOOT, mapW, mapH, this.blockers);
  }

  private nearPlayer(x: number, y: number, radius: number): boolean {
    return Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < radius;
  }

  /** Live world position of an interactable (NPC actors move; props do not). */
  private livePosition(item: Interactable): { x: number; y: number } {
    if (item.kind === "npc") {
      const npc = this.npcAmbients.find((entry) => entry.item.id === item.id);
      if (npc) return { x: npc.actor.container.x, y: npc.actor.container.y };
    }
    return { x: item.x, y: item.y };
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
    // Riverbank: a warm sand lip so water reads as part of the terrain.
    for (const block of this.map.water) {
      this.add
        .rectangle(block.x * s - 4, block.y * s - 6, block.w * s + 8, block.h * s + 12, 0xe8dcb4, 0.45)
        .setOrigin(0, 0)
        .setDepth(-991);
    }
    for (const bridge of this.map.bridges ?? []) {
      this.drawBridge(bridge.x * s, bridge.y * s, bridge.w * s, bridge.h * s);
    }
  }

  /** Wooden footbridge drawn on top of the water (walkable corridor). */
  private drawBridge(x: number, y: number, w: number, h: number): void {
    const g = this.add.graphics().setDepth(-988);
    const vertical = h >= w;
    g.fillStyle(0x8a5c33, 0.95);
    g.fillRoundedRect(x - 3, y - 3, w + 6, h + 6, 6);
    g.fillStyle(0xb07f47, 1);
    g.fillRoundedRect(x, y, w, h, 5);
    g.lineStyle(1.5, 0x7d5228, 0.65);
    const plankStep = 10;
    if (vertical) {
      for (let py = y + 4; py < y + h; py += plankStep) {
        g.beginPath();
        g.moveTo(x + 1, py);
        g.lineTo(x + w - 1, py);
        g.strokePath();
      }
      g.fillStyle(0x6f4a25, 1);
      g.fillRect(x - 2, y, 3, h);
      g.fillRect(x + w - 1, y, 3, h);
    } else {
      for (let px = x + 4; px < x + w; px += plankStep) {
        g.beginPath();
        g.moveTo(px, y + 1);
        g.lineTo(px, y + h - 1);
        g.strokePath();
      }
      g.fillStyle(0x6f4a25, 1);
      g.fillRect(x, y - 2, w, 3);
      g.fillRect(x, y + h - 1, w, 3);
    }
  }

  /** Dirt paths drawn over the grass so routes read as real village roads. */
  private drawPaths(keys: StoryTextureKeys): void {
    const s = this.map.tileSize;
    for (const path of this.map.paths ?? []) {
      this.add
        .tileSprite(path.x * s, path.y * s, path.w * s, path.h * s, keys.path[1])
        .setOrigin(0, 0)
        .setAlpha(0.96)
        .setDepth(-993);
      // Soft worn edges so paths do not end in a hard line.
      const g = this.add.graphics().setDepth(-992);
      g.fillStyle(0xffffff, 0.06);
      g.fillRect(path.x * s, path.y * s, path.w * s, 3);
      g.fillStyle(0x2a3b25, 0.06);
      g.fillRect(path.x * s, path.y * s + path.h * s - 3, path.w * s, 3);
    }
  }

  /**
   * Renders decorative and structural props.
   *
   * Depth uses the prop's foot row so a player walking behind a tree or a house
   * is occluded correctly, while the prop's collision base stays small (see
   * `propCollisionBoxes`). Overhanging canopies therefore never inflate the
   * collision footprint.
   */
  private drawProps(): void {
    const s = this.map.tileSize;
    const swaying: Phaser.GameObjects.Image[] = [];
    for (const prop of this.map.props ?? []) {
      const key = this.propKeys[prop.kind];
      if (!key) continue;
      const variant = prop.variant ?? 0;
      const variantKey = this.textures.exists(`${key}-${variant % 3}`) ? `${key}-${variant % 3}` : key;
      const base = storyPropTextureSize(prop.kind);
      const footX = prop.x * s + (prop.w ?? 1) * (s / 2);
      const footY = (prop.y + 1) * s;
      // Ground decor (shade, silt, foam, logs on the floor) never occludes an
      // actor, so it sits below every depth-sorted object and above the tiles.
      const depth = prop.ground ? -980 : depthFor(footY);
      const image = this.add.image(footX, footY, variantKey).setOrigin(0.5, 1).setDepth(depth);

      // Wide props scale their art to the declared tile span, not their collision.
      if (propScalesWithSpan(prop.kind) && prop.w && prop.w > 1) {
        const targetWidth = prop.w * s;
        image.setScale(Math.max(0.6, targetWidth / base.width), 1);
      }
      if (prop.scale) image.setScale(image.scaleX * prop.scale, image.scaleY * prop.scale);

      if (
        !prop.ground &&
        (prop.kind === "tree-large" || prop.kind === "tree-small" || prop.kind === "bush" || prop.kind === "flowers")
      ) {
        swaying.push(image);
      }
    }

    if (this.reducedMotion) return;
    swaying.forEach((image, index) => {
      const gentle = image.texture.key.includes("flowers");
      this.tweens.add({
        targets: image,
        angle: gentle ? { from: -0.7, to: 0.7 } : { from: -1.1, to: 1.1 },
        duration: (gentle ? 3200 : 2400) + (index % 5) * 220,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    });
  }

  private drawBlockers(keys: StoryTextureKeys): void {
    const s = this.map.tileSize;
    const trees: Phaser.GameObjects.Image[] = [];
    for (const block of this.map.blockers) {
      const x = block.x * s;
      const y = block.y * s;
      const w = block.w * s;
      const h = block.h * s;

      // Collision geometry is authoritative in `storyCollisionPixels` (built
      // before this pass); visuals here never modify it.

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
      } else if (block.kind === "path") {
        // Paths never collide; they are pure ground decoration.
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

  /**
   * Persistent consequence of a committed choice: a small sign at the
   * decision anchor, driven by `regionStates` (already persisted by the
   * effect executor). Render-only — it never mutates domain state, and it
   * fades in unless reduced motion is preferred.
   */
  private drawWorldEffectSign(): void {
    const state = useGameStore.getState().storyMode;
    const effect = resolveStoryWorldEffect(this.map.regionId, state);
    if (!effect) return;
    const anchor =
      this.map.interactables.find((item) => item.id === effect.anchorId) ??
      this.map.landmarks.find((item) => item.id === effect.anchorId);
    if (!anchor) return;
    const x = anchor.x;
    const y = anchor.y - 72;
    const sign = this.add
      .text(x, y, effect.label, {
        fontFamily: "Nunito, sans-serif",
        fontSize: "13px",
        color: "#253f31",
        backgroundColor: "#fdf6e3",
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 1)
      .setDepth(depthFor(anchor.y) + 1);
    if (!this.reducedMotion) {
      sign.setAlpha(0);
      this.tweens.add({ targets: sign, alpha: 1, duration: 420 });
    }
  }

  private renderInteractables(): void {
    const playerAccent = getStoryCharacter("player")?.accent ?? "#3f7a52";
    for (const item of this.map.interactables) {
      if (item.kind === "npc") {
        const accent = item.characterId ? getStoryCharacter(item.characterId)?.accent ?? playerAccent : playerAccent;
        const actor = createActor(this, item.x, item.y, lookForCharacter(item.id, accent), "down");
        this.npcActors.push(actor);
        this.npcAmbients.push({
          actor,
          item,
          homeX: item.x,
          homeY: item.y,
          targetX: item.x,
          targetY: item.y,
          waitUntil: 0,
        });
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
    this.keys = keyboard.addKeys("W,A,S,D,E,SHIFT") as Record<string, Phaser.Input.Keyboard.Key>;
    const onEscape = (): void => {
      gameBridge.emit(this.paused ? GAME_EVENTS.STORY_RESUME_GAME : GAME_EVENTS.STORY_PAUSE_GAME, {});
    };
    keyboard.on("keydown-ESC", onEscape);
    const cleanups: Array<() => void> = [() => void keyboard.off("keydown-ESC", onEscape)];
    // The collision-debug key is only bound when a developer explicitly opted
    // in; ordinary player input can never reach the overlay.
    if (collisionDebugEnabled()) {
      const onDebug = (): void => this.toggleDebug();
      keyboard.on(`keydown-${STORY_DEBUG_KEY}`, onDebug);
      cleanups.push(() => void keyboard.off(`keydown-${STORY_DEBUG_KEY}`, onDebug));
    }
    cleanups.push(attachKeyboardFocusGuard(keyboard));
    this.cleanup.push(...cleanups);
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
    const wantsSprint = Boolean(this.keys?.SHIFT?.isDown || this.sprintHeld);
    this.stamina = stepStoryStamina(this.stamina, {
      wantSprint: wantsSprint && !this.paused && !this.dialogueOpen && !this.restarting,
      moving: move.x !== 0 || move.y !== 0,
      dtMs: delta,
      nowMs: this.time.now,
    });
    this.reportStamina();

    if (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.E)) {
      // Same validated handler for both input paths: exit when in range,
      // otherwise the selected interactable.
      if (this.targetExit) this.enterExit(this.targetExit);
      else this.interact(this.target);
    }
    if (move.facing) {
      this.facing = move.facing;
      this.playerActor.setFacing(cardinalFacing(move.facing));
    }
    if (move.x === 0 && move.y === 0) {
      this.playerActor.setMoving(false);
      return;
    }
    this.playerActor.setMoving(true);

    const step =
      (Math.min(delta, MAX_FRAME_STEP_MS) / 1000) *
      SPEED *
      (this.stamina.sprinting ? STORY_SPRINT_CONFIG.speedMultiplier : 1);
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

  private reportStamina(): void {
    const rounded = Math.round(this.stamina.stamina * 10) / 10;
    if (rounded === this.lastStaminaReport && !this.stamina.sprinting) return;
    this.lastStaminaReport = rounded;
    gameBridge.emit(GAME_EVENTS.STORY_STAMINA_CHANGED, {
      stamina: rounded,
      sprinting: this.stamina.sprinting,
      exhausted: this.stamina.exhausted,
    });
  }

  private updateTarget(): void {
    const storyState = useGameStore.getState().storyMode;
    this.resolveNearbyExit(storyState);
    // Priority: an unlocked region exit outranks every nearby interactable, so
    // a decorative prop can never block mandatory region travel.
    if (this.targetExit) {
      this.setInteractionTarget(
        { id: this.targetExit.id, label: this.targetExit.label, prompt: `Masuk ${this.targetLabel(this.targetExit)}`, kind: "exit" },
        this.targetExit,
        null,
      );
      return;
    }
    let best: Interactable | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const item of this.map.interactables) {
      if (!evaluateStoryConditions(storyState, item.conditions)) continue;
      const pos = this.livePosition(item);
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, pos.x, pos.y);
      if (distance <= INTERACT_RADIUS && distance < bestDistance) {
        best = item;
        bestDistance = distance;
      }
    }
    const bestPos = best ? this.livePosition(best) : null;
    const bestKey = best && bestPos ? `${best.id}:${Math.round(bestPos.x)}:${Math.round(bestPos.y)}` : null;
    if (bestKey !== null && bestKey === this.targetId) return;
    this.setInteractionTarget(
      best
        ? { id: best.id, label: best.label, prompt: best.prompt, kind: best.kind }
        : { id: null, label: "", prompt: "", kind: null }, 
      null,
      best,
    );
  }

  /** "Jalan ke Whispering Woods" → "Whispering Woods" for the action prompt. */
  private targetLabel(exit: StoryRegionMap["exits"][number]): string {
    return getStoryRegion(exit.toRegionId)?.name ?? exit.label.replace(/^Jalan ke /, "");
  }

  /** Nearest in-range exit, split into unlocked (travel) and locked (hint). */
  private resolveNearbyExit(state: StoryModeState): void {
    let unlocked: StoryRegionMap["exits"][number] | null = null;
    let unlockedDistance = Number.POSITIVE_INFINITY;
    let locked: StoryRegionMap["exits"][number] | null = null;
    let lockedDistance = Number.POSITIVE_INFINITY;
    for (const exit of this.validExits) {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, exit.x, exit.y);
      if (distance > exit.radius) continue;
      if (evaluateStoryConditions(state, exit.requires)) {
        if (distance < unlockedDistance) {
          unlocked = exit;
          unlockedDistance = distance;
        }
      } else if (distance < lockedDistance) {
        locked = exit;
        lockedDistance = distance;
      }
    }
    this.targetExit = unlocked;
    this.nearbyLockedExit = locked;
  }

  /**
   * Publishes the authoritative interaction target to React. A stable key
   * prevents per-frame re-emission and target flicker.
   */
  private setInteractionTarget(
    payload: StoryInteractTargetPayload,
    exit: StoryRegionMap["exits"][number] | null,
    item: Interactable | null,
  ): void {
    const position = exit ? { x: exit.x, y: exit.y } : item ? this.livePosition(item) : null;
    const key = payload.id && position ? `${payload.id}:${Math.round(position.x)}:${Math.round(position.y)}:${payload.kind}` : null;
    if (key === this.targetId) return;
    this.targetId = key;
    this.targetExit = exit;
    this.target = item;
    if (payload.id && position && this.prompt) {
      this.prompt.setText(`E — ${payload.prompt}`).setPosition(position.x, position.y - 65).setVisible(true);
    } else {
      this.prompt?.setVisible(false);
    }
    gameBridge.emit(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, payload);
  }

  private interact(item: Interactable | null): void {
    if (!item || this.interacting || this.paused || this.restarting || this.dialogueOpen) return;
    const pos = this.livePosition(item);
    const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, pos.x, pos.y);
    if (distance > INTERACT_RADIUS + 5) return;

    // Face the target and give immediate visual feedback.
    const dx = pos.x - this.player.x;
    const dy = pos.y - this.player.y;
    const face: Facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    this.facing = face;
    this.playerActor.setFacing(face);
    this.playerActor.react();
    if (item.kind === "npc") {
      this.npcAmbients.find((entry) => entry.item.id === item.id)?.actor.setFacing(
        face === "left" ? "right" : face === "right" ? "left" : face === "up" ? "down" : "up",
      );
    }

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
    // Report locked-exit proximity once per change so the HUD can explain the
    // missing prerequisite; unlocked travel is handled by updateTarget.
    const locked = this.nearbyLockedExit;
    const lockedId = locked?.id ?? null;
    if (lockedId === this.lastLockedExitId) return;
    this.lastLockedExitId = lockedId;
    gameBridge.emit(
      GAME_EVENTS.STORY_EXIT_LOCKED,
      locked ? { exitId: locked.id, label: locked.label, toRegionId: locked.toRegionId } : null,
    );
  }

  /**
   * Single validated exit activation path shared by the E key, the mobile
   * Interaksi button, and the on-canvas exit hit. Revalidates the exit against
   * authoritative Story Mode state, then freezes the scene for the transition.
   */
  private enterExit(exit: StoryRegionMap["exits"][number]): void {
    if (this.restarting || this.paused || this.dialogueOpen || this.interacting) return;
    const state = useGameStore.getState().storyMode;
    if (!validateStoryExit(exit, this.map).valid) return;
    if (!evaluateStoryConditions(state, exit.requires)) return;
    if (state.activeRegionId && state.activeRegionId !== this.map.regionId) return;
    const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, exit.x, exit.y);
    if (distance > exit.radius) return;
    this.restarting = true;
    // Freeze input: clear held touch/sprint so the destination never inherits
    // a stuck direction from the frame the player travelled.
    this.touch = { x: 0, y: 0 };
    this.sprintHeld = false;
    this.targetExit = null;
    this.target = null;
    this.targetId = null;
    this.prompt?.setVisible(false);
    gameBridge.emit(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, { id: null, label: "", prompt: "", kind: null });
    // Emitted exactly once after a short fade: `restarting` gates every later
    // activation until the scene is restarted by STORY_SET_REGION.
    this.cameras.main.fadeOut(160, 32, 48, 43);
    this.time.delayedCall(160, () => {
      gameBridge.emit(GAME_EVENTS.STORY_EXIT_ENTERED, {
        exitId: exit.id,
        label: exit.label,
        toRegionId: exit.toRegionId,
        toEpisodeId: exit.toEpisodeId,
      });
    });
  }

  // --- navigation marker ----------------------------------------------------

  private bindNavigation(): void {
    this.cleanup.push(
      gameBridge.on(GAME_EVENTS.STORY_SET_NAV_TARGET, (payload) => this.applyNavRequest(payload)),
      // Authoritative progression changes (dialogue choice, quest event,
      // reset) re-validate the drawn marker against the quest engine so a
      // completed objective never keeps a ring/pin/route on screen.
      gameBridge.on(GAME_EVENTS.STORY_REGION_CHANGED, () => this.clearNavMarker()),
      this.onStoryStateChanged(() => this.revalidateNavTarget()),
    );
    this.reportPlayerMoved();
  }

  /** Subscribes to authoritative Story Mode store changes. */
  private onStoryStateChanged(handler: () => void): () => void {
    return useGameStore.subscribe(handler);
  }

  /**
   * Entry point for every navigation request.
   *
   * Ordering rules: an older revision can never overwrite a newer target, and
   * a target whose objective is no longer the authoritative active objective
   * (or whose region differs from the live scene) is cleared instead of drawn.
   */
  private applyNavRequest(
    payload:
      | (StorySetNavTargetPayload & { clear?: false })
      | { clear: true; revision?: number }
      | null,
  ): void {
    const revision = payload && "revision" in payload ? payload.revision : undefined;
    if (!payload || ("clear" in payload && payload.clear) || !("targetId" in payload)) {
      if (revision !== undefined) {
        if (revision < this.navRevision) return; // stale clear: newer target already accepted
        this.navRevision = revision;
      }
      this.clearNavMarker();
      return;
    }

    const acceptance = evaluateNavTargetAcceptance({
      revision,
      lastRevision: this.navRevision,
      objectiveId: payload.objectiveId,
      currentObjectiveId: selectStoryObjective(useGameStore.getState().storyMode)?.objectiveId ?? null,
      regionId: payload.regionId,
      sceneRegionId: this.map.regionId,
    });
    if (acceptance === "ignore-stale") return;
    if (revision !== undefined) this.navRevision = Math.max(this.navRevision, revision);
    if (acceptance === "reject-clear") {
      this.clearNavMarker();
      return;
    }
    this.showNavMarker(payload);
  }

  /**
   * Re-checks the drawn marker against the quest engine. Called whenever the
   * authoritative Story Mode state changes (objective completion, reset,
   * region switch). Clears the marker when it is no longer backed by an
   * active incomplete objective.
   */
  private revalidateNavTarget(): void {
    if (!this.navMarker && !this.navRoute) return;
    if (this.navRegionId && this.navRegionId !== this.map.regionId) {
      this.clearNavMarker();
      return;
    }
    const storyState = useGameStore.getState().storyMode;
    // Region-exit markers are navigation intents, not quest objectives. Keep
    // them only while the exit exists here and its authored prerequisites hold.
    if (this.navObjectiveId?.startsWith("transition-")) {
      const exit = this.map.exits.find((item) => item.id === this.navTargetId);
      if (!exit || !evaluateStoryConditions(storyState, exit.requires)) this.clearNavMarker();
      return;
    }
    const objective = selectStoryObjective(storyState);
    if (!objective) {
      this.clearNavMarker();
      return;
    }
    if (this.navObjectiveId && this.navObjectiveId !== objective.objectiveId) {
      this.clearNavMarker();
      return;
    }
    const currentTarget = resolveObjectiveWorldTarget(
      {
        id: objective.objectiveId,
        type: objective.targetType,
        targetId: objective.targetId,
        description: objective.description,
      },
      this.map,
      storyState,
    );
    if (!currentTarget || currentTarget.id !== this.navTargetId) this.clearNavMarker();
  }

  /**
   * Story-specific route renderer: warm cream path with arrow ticks and a
   * pulsing destination pin. Arrival swaps the path for a soft ring.
   */
  private showNavMarker(payload: StorySetNavTargetPayload): void {
    const state = payload.state ?? "path";
    // Re-render only when the same target keeps a plain path state; every
    // other transition rebuilds so no old label/ring/tween survives.
    if (this.navTargetId === payload.targetId && this.navMarker && state === "path" && this.navObjectiveId === (payload.objectiveId ?? null)) {
      this.navMarker.setPosition(payload.x, payload.y);
      this.drawRoute(payload.route);
      return;
    }
    this.clearNavMarker();

    this.navTargetId = payload.targetId;
    this.navObjectiveId = payload.objectiveId ?? null;
    this.navRegionId = payload.regionId ?? this.map.regionId;

    if (state === "arrived") {
      // Arrival is a transient confirmation, not a permanent objective ring:
      // one expanding pulse that destroys itself and leaves no target behind.
      const ring = this.add
        .circle(payload.x, payload.y, 26, 0xe5bc50, 0)
        .setStrokeStyle(3, 0xe5bc50, 0.9)
        .setDepth(1840);
      this.tweens.add({
        targets: ring,
        scale: { from: 0.7, to: 1.5 },
        alpha: { from: 0.9, to: 0 },
        duration: this.reducedMotion ? 700 : 1300,
        onComplete: () => ring.destroy(),
      });
      return;
    }

    if (state === "unreachable") {
      // A blocked target has no walkable route; drawing a route would be a lie.
      return;
    }

    const pin = this.add.graphics();
    const pinColor = 0xe5bc50;
    pin.fillStyle(pinColor, 1).fillTriangle(-12, 0, 12, 0, 0, 20);
    pin.fillStyle(pinColor, 1).fillRoundedRect(-12, -30, 24, 32, 7);
    pin.fillStyle(0xfffdf0, 1).fillRoundedRect(-7, -25, 14, 22, 4);
    pin.fillStyle(0x246747, 1).fillTriangle(-5, -14, 5, -14, 0, -6);
    const label = this.add
      .text(0, -42, payload.label, {
        fontFamily: "Nunito, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#20302b",
        backgroundColor: "#fff7d6",
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1);
    this.navMarker = this.add
      .container(payload.x, payload.y, [pin, label])
      .setDepth(1850);

    this.drawRoute(payload.route);
    if (this.reducedMotion) return;
    this.tweens.add({ targets: this.navMarker, y: payload.y - 6, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  /** Soft gold route line + arrow ticks between world-pixel waypoints. */
  private drawRoute(route?: Array<{ x: number; y: number }>): void {
    if (!route || route.length < 2) return;
    if (!this.navRoute) {
      this.navRoute = this.add.graphics().setDepth(1820);
    }
    const g = this.navRoute;
    g.clear();
    g.lineStyle(9, 0xfff3c4, 0.22);
    g.beginPath();
    g.moveTo(route[0].x, route[0].y);
    for (let i = 1; i < route.length; i += 1) g.lineTo(route[i].x, route[i].y);
    g.strokePath();
    g.lineStyle(3, 0xe5bc50, 0.85);
    g.beginPath();
    g.moveTo(route[0].x, route[0].y);
    for (let i = 1; i < route.length; i += 1) g.lineTo(route[i].x, route[i].y);
    g.strokePath();
    // Direction ticks along each segment.
    for (let i = 1; i < route.length; i += 1) {
      const a = route[i - 1];
      const b = route[i];
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const ticks = Math.max(1, Math.floor(dist / 44));
      for (let t = 1; t <= ticks; t += 1) {
        const px = a.x + ((b.x - a.x) * t) / (ticks + 1);
        const py = a.y + ((b.y - a.y) * t) / (ticks + 1);
        const nx = Math.cos(angle);
        const ny = Math.sin(angle);
        g.fillStyle(0xb98a24, 0.9);
        g.fillTriangle(
          px + nx * 5,
          py + ny * 5,
          px - nx * 3 + ny * 4,
          py - ny * 3 - nx * 4,
          px - nx * 3 - ny * 4,
          py - ny * 3 + nx * 4,
        );
      }
    }
  }

  /**
   * Idempotent navigation cleanup: kills the marker's tweens, destroys the
   * marker, its children, and the route graphics, then forgets the target.
   * Safe to call any number of times, before creation, and after shutdown.
   */
  private clearNavMarker(): void {
    this.destroyNavVisuals();
    this.navTargetId = null;
    this.navObjectiveId = null;
    this.navRegionId = null;
  }

  /** Destroys navigation display objects without touching target bookkeeping. */
  private destroyNavVisuals(): void {
    const marker = this.navMarker;
    this.navMarker = null;
    if (marker) {
      try {
        this.tweens.killTweensOf(marker);
        marker.each((child: Phaser.GameObjects.GameObject) => {
          this.tweens.killTweensOf(child);
        });
        marker.destroy(true);
      } catch {
        // Scene already torn down: the display list is gone with it.
      }
    }
    const route = this.navRoute;
    this.navRoute = null;
    if (route) {
      try {
        route.clear();
        route.destroy();
      } catch {
        // Same as above: nothing left to clean.
      }
    }
  }

  /**
   * Developer-only collision overlay toggle. No player-facing input is bound
   * to it: the F2 key only reaches this method when collision debug is
   * explicitly enabled (see `collisionDebugEnabled`).
   */
  private toggleDebug(): void {
    this.setDebugVisible(!this.debugVisible);
  }

  /**
   * Applies collision-debug visibility. Enabling draws the overlay; disabling
   * clears every Graphics command, hides and destroys the layer so no grid or
   * stale outline can remain on screen or on the display list.
   */
  private setDebugVisible(visible: boolean): void {
    if (visible && !collisionDebugEnabled()) {
      // Hard guard: production (or un-flagged) builds can never draw it.
      visible = false;
    }
    this.debugVisible = visible;
    if (!visible) {
      this.destroyDebugLayer();
      return;
    }
    if (!this.debugLayer) this.debugLayer = this.add.graphics().setDepth(1950);
    this.drawDebugOverlay(this.debugLayer);
  }

  private drawDebugOverlay(g: Phaser.GameObjects.Graphics): void {
    drawCollisionDebugOverlay(g, {
      blockers: this.blockers,
      bridges: storyBridgePixels(this.map),
      player: this.player,
      footHalfWidth: FOOT_HALF_WIDTH,
      footHalfHeight: FOOT_HALF_HEIGHT,
      map: this.map,
    });
    g.setVisible(true);
  }

  /** Destroys the debug Graphics entirely (idempotent). */
  private destroyDebugLayer(): void {
    const layer = this.debugLayer;
    this.debugLayer = null;
    if (!layer) return;
    try {
      this.tweens.killTweensOf(layer);
      layer.clear();
      layer.setVisible(false);
      layer.destroy();
    } catch {
      // Scene already torn down; the display list went with it.
    }
  }

  /** Restores the production default: debug off, no layer, no stale state. */
  private resetDebugOverlay(): void {
    this.debugVisible = false;
    this.destroyDebugLayer();
  }

  // --- pause overlay --------------------------------------------------------

  private setPaused(value: boolean): void {
    this.paused = value;
    this.touch = { x: 0, y: 0 };
    this.sprintHeld = false;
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
      gameBridge.on(GAME_EVENTS.STORY_REQUEST_INTERACT, () => {
        if (this.restarting || this.paused || this.dialogueOpen) return;
        if (this.targetExit) this.enterExit(this.targetExit);
        else this.interact(this.target);
      }),
      gameBridge.on(GAME_EVENTS.PLAYER_INPUT, (payload) => {
        this.sprintHeld = Boolean(payload.sprint);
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
    // Destroy (not just forget) navigation + debug visuals so a restarted or
    // reused scene can never inherit markers, routes, rings, or the grid.
    this.clearNavMarker();
    this.navRevision = 0;
    this.resetDebugOverlay();
    this.npcActors = [];
    this.npcAmbients = [];
    this.waterTiles = [];
    this.pauseLayer = null;
    this.pauseBackground = null;
    this.pauseLabel = null;
    this.prompt = null;
    this.ambientOverlay = null;
  }

  /** Test/inspection hooks: the lifecycle must be observable without a renderer. */
  isCollisionDebugVisible(): boolean {
    return this.debugVisible;
  }

  hasCollisionDebugLayer(): boolean {
    return this.debugLayer !== null;
  }

  hasNavMarker(): boolean {
    return this.navMarker !== null;
  }

  hasNavRoute(): boolean {
    return this.navRoute !== null;
  }

  currentNavTargetId(): string | null {
    return this.navTargetId;
  }
}
