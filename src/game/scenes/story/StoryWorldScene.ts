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
import { wildlifeForRegion } from "@/data/story-mode/wildlifeDefinitions";
import type { StoryWildlifeDefinition } from "@/data/story-mode/wildlifeDefinitions";
import {
  cameraZoomFor,
  canStandAt,
  normalizeMoveInput,
  createStoryStaminaState,
  stepStoryStamina,
  STORY_SPRINT_CONFIG,
  type StoryBox,
  type StoryStaminaState,
} from "./storyGeometry";
import { ensureAmbientTexture, ensureLeafTexture } from "./storyTextures";
import {
  STORY_PLAYER_FOOTPRINT,
  makeTileWalkable,
  nearestWalkableTile,
  storyBridgePixels,
  storyCollisionPixels,
} from "@/data/story-mode/storyMapCollision";
import { planTapRoute } from "@/game/systems/navigation/walkability";
import { createActor, lookForCharacter, type StoryActor } from "./storyCharacterRenderer";
import {
  createIsoProjection,
  projectedBounds,
  screenDirectionToWorld,
  screenToWorld,
  worldDirectionScreenScale,
  worldToScreen,
  type IsoBounds,
  type IsoProjection,
} from "./storyIso";
import { drawStoryBlocker, drawStoryProp, drawStoryExitGate, drawStoryTerrain, storyBlockFoot, storyPropFoot } from "./storyIsoRender";
import { collisionDebugEnabled, STORY_DEBUG_KEY } from "./collisionDebug";
import { drawCollisionDebugOverlay } from "./collisionDebugOverlay";
import { collectibleVisual } from "@/data/story-mode/collectibleVisuals";
import { drawStoryCollectible } from "./storyCollectibleArt";
import { drawWorldConsequence } from "./storyWorldConsequenceArt";
import {
  createWildlifeActor,
  stepWildlife,
  type StoryWildlifeActor,
} from "./storyWildlifeRenderer";

const SPEED = 190;
/** Foot collision box half-extents (logical world pixels). */
const FOOT_HALF_WIDTH = STORY_PLAYER_FOOTPRINT.halfWidth;
const FOOT_HALF_HEIGHT = STORY_PLAYER_FOOTPRINT.halfHeight;
/** NPC wander footprint (slightly smaller than the player's). */
const NPC_FOOT = { halfWidth: 9, halfHeight: 7 };
const INTERACT_RADIUS = 58;
const MAX_FRAME_STEP_MS = 50;
/** NPCs never roam further than this from their authored post. */
const NPC_WANDER_RADIUS = 40;
/** Everything terrain sits below every actor/depth-sorted prop. */
const TERRAIN_DEPTH = -10_000_000;
/** Ground decor never occludes an actor. */
const GROUND_PROP_BASE = -1_000_000;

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
 * Story Mode world — isometric 2.5D presentation over the unchanged logical
 * simulation.
 *
 * The single source of gameplay truth remains **logical world pixels**
 * (`this.player`, NPC records, collision boxes, A*, exits, checkpoints). Only
 * presentation is projected through `storyIso`; the renderer is never the
 * source of truth for collision. This is what lets the existing save format,
 * collision tests and navigation tests stay valid while the map looks and
 * moves like Mission Mode.
 */
export class StoryWorldScene extends Phaser.Scene {
  private map!: StoryRegionMap;
  /** Logical world-pixel player position (never projected, never saved as screen). */
  private player: { x: number; y: number } = { x: 0, y: 0 };
  private projection: IsoProjection | null = null;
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
  /** Interactive wildlife in range (separate from story interactables). */
  private targetWildlife: StoryWildlifeDefinition | null = null;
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
  private reducedMotion = false;
  private spawnOverride: { x: number; y: number; facing: Facing } | null = null;
  private restarting = false;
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
  /** Logical world-pixel waypoints from tap/click-to-move. */
  private tapRoute: Array<{ x: number; y: number }> = [];
  private npcAmbients: Array<{
    actor: StoryActor;
    item: Interactable;
    x: number;
    y: number;
    homeX: number;
    homeY: number;
    targetX: number;
    targetY: number;
    waitUntil: number;
  }> = [];
  /** Physical collectible objects, keyed by interactable id (collect kinds only). */
  private collectibleObjects = new Map<
    string,
    { item: Interactable; container: Phaser.GameObjects.Container; label: Phaser.GameObjects.Text }
  >();
  /** Wildlife actors in this region (presentation only). */
  private wildlifeActors: StoryWildlifeActor[] = [];
  /** Persistent consequence structures, rebuilt from `regionStates`. */
  private consequenceObjects: Phaser.GameObjects.GameObject[] = [];
  private lastConsequenceState: string | null = null;
  private unsubStoryState: (() => void) | null = null;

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
    this.collectibleObjects.clear();
    this.wildlifeActors = [];
    this.consequenceObjects = [];
    this.lastConsequenceState = null;
    this.tapRoute = [];
    this.paused = false;
    this.dialogueOpen = false;
    this.interacting = false;
    this.restarting = false;
    this.sprintHeld = false;
    this.stamina = createStoryStaminaState();
    this.lastStaminaReport = -1;
    this.targetId = null;
    this.target = null;
    this.targetWildlife = null;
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
    this.projection = createIsoProjection(this.map.cols, this.map.rows, this.map.tileSize);
    // One authoritative collider set for movement, NPCs, debug overlay and A*.
    this.blockers = storyCollisionPixels(this.map);

    this.drawTerrain();
    this.drawProps();
    this.drawBlockers();
    this.renderInteractables();
    this.validExits = this.map.exits.filter((exit) => validateStoryExit(exit, this.map).valid);
    this.renderExits();
    this.renderWildlife();
    this.renderWorldConsequences();
    this.drawWorldEffectSign();
    this.createPlayer();
    this.createPrompt();
    this.createAtmosphere();
    this.createInput();
    this.bindTapToMove();
    this.bindBridge();
    this.setupCamera();
    this.bindNavigation();
    // Live consequence updates: a choice committed while the scene is live
    // rebuilds the region's structure without a reload or a re-entry.
    this.unsubStoryState = this.onStoryStateChanged(() => this.syncWorldConsequences());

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
    const frozen = this.paused || this.restarting || this.dialogueOpen;
    // Actors keep breathing while the world is paused/dialogue is open, but no
    // one moves and no gameplay trigger fires.
    for (const actor of this.npcActors) actor.update(time, delta, this.reducedMotion);
    this.playerActor.update(time, delta, this.reducedMotion);
    if (frozen) return;
    this.move(delta);
    this.syncPlayerVisual();
    this.updateTarget();
    this.updateZones();
    this.updateExits();
    this.updateNpcs(time, delta);
    this.updateWildlife(time, delta);
    this.reportPlayerMoved();
  }

  /** Logical world-pixel position projected to the screen; identity fallback for stubs. */
  private project(wx: number, wy: number, elevation = 0): { x: number; y: number } {
    if (!this.projection) return { x: wx, y: wy - elevation };
    return worldToScreen(this.projection, wx, wy, elevation);
  }

  private syncPlayerVisual(): void {
    const at = this.project(this.player.x, this.player.y);
    this.playerActor.setPosition(at.x, at.y);
  }

  private syncNpcVisual(npc: (typeof this.npcAmbients)[number]): void {
    const at = this.project(npc.x, npc.y);
    npc.actor.setPosition(at.x, at.y);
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
   * rules, avoids the player and other NPCs, and stops during dialogue/pause.
   * Positions are logical world pixels; only the visual container is projected.
   */
  private updateNpcs(time: number, delta: number): void {
    const s = this.map.tileSize;
    const mapW = this.map.cols * s;
    const mapH = this.map.rows * s;
    const cardinals: Facing[] = ["down", "left", "up", "right"];
    for (const npc of this.npcAmbients) {
      const { actor } = npc;
      if (actor.moving) {
        const dx = npc.targetX - npc.x;
        const dy = npc.targetY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 2) {
          actor.setMoving(false);
          npc.waitUntil = time + Phaser.Math.Between(1800, 4600);
          continue;
        }
        const step = (Math.min(delta, MAX_FRAME_STEP_MS) / 1000) * 42;
        const nx = npc.x + (dx / dist) * step;
        const ny = npc.y + (dy / dist) * step;
        actor.setFacing(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
        if (
          Math.hypot(nx - npc.homeX, ny - npc.homeY) <= NPC_WANDER_RADIUS &&
          this.isFreeForNpc(nx, ny, mapW, mapH) &&
          !this.nearPlayer(nx, ny, 34)
        ) {
          npc.x = nx;
          npc.y = ny;
          this.syncNpcVisual(npc);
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

  /** Live logical position of an interactable (NPC actors move; props do not). */
  private livePosition(item: Interactable): { x: number; y: number } {
    if (item.kind === "npc") {
      const npc = this.npcAmbients.find((entry) => entry.item.id === item.id);
      if (npc) return { x: npc.x, y: npc.y };
    }
    return { x: item.x, y: item.y };
  }

  // --- world rendering ------------------------------------------------------

  private drawTerrain(): void {
    const g = this.add.graphics().setDepth(TERRAIN_DEPTH);
    drawStoryTerrain(g, this.map, this.projection as IsoProjection);
  }

  /**
   * Renders decorative and structural props.
   *
   * Depth uses the projected foot baseline so a player walking behind a tree or
   * a house is occluded correctly, while collision stays on the logical
   * footprint (`propCollisionBoxes`). Ground decor is pushed below actors.
   */
  private drawProps(): void {
    const p = this.projection as IsoProjection;
    for (const prop of this.map.props ?? []) {
      const foot = storyPropFoot(p, prop);
      const depth = prop.ground ? GROUND_PROP_BASE + foot.y : foot.y;
      const g = this.add.graphics().setDepth(depth);
      drawStoryProp(g, prop, p, this.map.palette.accent);
    }
  }

  private drawBlockers(): void {
    const p = this.projection as IsoProjection;
    this.map.blockers.forEach((block, index) => {
      if (block.kind === "wall" || block.kind === "path") return;
      const foot = storyBlockFoot(p, block);
      const g = this.add.graphics().setDepth(foot.y);
      drawStoryBlocker(g, block, p, index);
    });
  }

  /**
   * Persistent consequence of a committed choice: a small sign at the
   * decision anchor, driven by `regionStates`. Render-only — it never mutates
   * domain state, and it fades in unless reduced motion is preferred.
   */
  private drawWorldEffectSign(): void {
    const state = useGameStore.getState().storyMode;
    const effect = resolveStoryWorldEffect(this.map.regionId, state);
    if (!effect) return;
    const anchor =
      this.map.interactables.find((item) => item.id === effect.anchorId) ??
      this.map.landmarks.find((item) => item.id === effect.anchorId);
    if (!anchor) return;
    const at = this.project(anchor.x, anchor.y);
    const sign = this.add
      .text(at.x, at.y - 72, effect.label, {
        fontFamily: "Nunito, sans-serif",
        fontSize: "13px",
        color: "#253f31",
        backgroundColor: "#fdf6e3",
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 1)
      .setDepth(at.y + 1);
    if (!this.reducedMotion) {
      sign.setAlpha(0);
      this.tweens.add({ targets: sign, alpha: 1, duration: 420 });
    }
  }

  private renderInteractables(): void {
    const playerAccent = getStoryCharacter("player")?.accent ?? "#3f7a52";
    const collected = new Set(useGameStore.getState().storyMode.collectedItemIds);
    for (const item of this.map.interactables) {
      const at = this.project(item.x, item.y);
      if (item.kind === "npc") {
        const accent = item.characterId ? getStoryCharacter(item.characterId)?.accent ?? playerAccent : playerAccent;
        const actor = createActor(this, at.x, at.y, lookForCharacter(item.id, accent), "down");
        this.npcActors.push(actor);
        this.npcAmbients.push({
          actor,
          item,
          x: item.x,
          y: item.y,
          homeX: item.x,
          homeY: item.y,
          targetX: item.x,
          targetY: item.y,
          waitUntil: 0,
        });
        this.bindInteractHit(actor.container, item, true);
      } else if (item.kind === "collect") {
        // Collected items never reappear: the journal owns them from now on.
        if (item.collectibleId && collected.has(item.collectibleId)) continue;
        this.createCollectibleObject(item, at);
      } else {
        const marker = this.add.graphics();
        const color = 0x4f8fb0;
        marker.fillStyle(color, 1).fillRoundedRect(-11, -30, 22, 22, 6);
        marker.fillStyle(0xfffffb, 0.9).fillRoundedRect(-7, -26, 14, 14, 4);
        marker.fillStyle(color, 1).fillTriangle(-4, -12, 4, -12, 0, -4);
        const container = this.add.container(at.x, at.y, [marker]).setDepth(at.y);
        if (!this.reducedMotion) {
          this.tweens.add({
            targets: container,
            y: at.y - 6,
            duration: 1100,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut",
          });
        }
        this.bindInteractHit(container, item, false);
      }

      const labelY = item.kind === "collect" ? -58 : -46;
      const label = this.add
        .text(at.x, at.y + labelY, item.label, {
          fontFamily: "Nunito, sans-serif",
          fontSize: "12px",
          color: "#20302b",
          backgroundColor: "#fffff0",
          padding: { x: 5, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(at.y + 0.5);
      const existing = this.collectibleObjects.get(item.id);
      if (existing) existing.label = label;
    }
  }

  /** Physical model for one collectible, plus a soft glow so it reads as loot. */
  private createCollectibleObject(item: Interactable, at: { x: number; y: number }): void {
    const visual = item.collectibleId ? collectibleVisual(item.collectibleId) : undefined;
    const g = this.add.graphics();
    if (visual) drawStoryCollectible(g, visual.kind, 0, 0, visual.scale ?? 1);
    else {
      g.fillStyle(0x9a70c7, 1).fillRoundedRect(-11, -30, 22, 22, 6);
      g.fillStyle(0xfffffb, 0.9).fillRoundedRect(-7, -26, 14, 14, 4);
    }
    const glow = this.add.graphics();
    glow.fillStyle(visual?.glow ?? 0xfff3c4, 0.22).fillEllipse(0, 0, 34, 13);
    const container = this.add.container(at.x, at.y, [glow, g]).setDepth(at.y);
    if (!this.reducedMotion) {
      this.tweens.add({
        targets: glow,
        alpha: 0.55,
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
    this.bindInteractHit(container, item, false);
    this.collectibleObjects.set(item.id, {
      item,
      container,
      label: null as unknown as Phaser.GameObjects.Text,
    });
  }

  /**
   * Removes a collected item from the world with a short lift + fade. Reduced
   * motion destroys it immediately. Idempotent: a second call is a no-op.
   */
  private removeCollectibleVisual(itemId: string, collectibleId?: string): void {
    for (const [interactableId, record] of this.collectibleObjects) {
      if (interactableId !== itemId && record.item.collectibleId !== collectibleId) continue;
      this.collectibleObjects.delete(interactableId);
      const { container, label } = record;
      if (label) {
        this.tweens.killTweensOf(label);
        label.destroy();
      }
      this.tweens.killTweensOf(container);
      if (this.reducedMotion) {
        container.destroy(true);
        continue;
      }
      this.tweens.add({
        targets: container,
        y: container.y - 22,
        alpha: 0,
        scale: 0.7,
        duration: 420,
        ease: "Cubic.easeOut",
        onComplete: () => container.destroy(true),
      });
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
      .on("pointerup", () => this.interact(item))
      // Tapping a hotspot belongs to the hotspot, never to tap-to-move.
      .on("pointerdown", (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event?: Event) => {
        event?.stopPropagation?.();
      });
    target.add(hit);
  }

  private renderExits(): void {
    const storyState = useGameStore.getState().storyMode;
    for (const exit of this.map.exits) {
      const at = this.project(exit.x, exit.y);
      // Physical gateway for every transition; the ring + label only add the
      // interaction affordance on top of it.
      const unlocked = evaluateStoryConditions(storyState, exit.requires);
      const gate = this.add.graphics().setDepth(at.y);
      drawStoryExitGate(gate, at.x, at.y, this.map.palette.accent, !unlocked);
      const marker = this.add.circle(at.x, at.y, 22, this.map.palette.accent, 0.32).setDepth(at.y - 0.5);
      if (!this.reducedMotion) {
        this.tweens.add({ targets: marker, alpha: 0.7, duration: 800, yoyo: true, repeat: -1 });
      }
      this.add
        .text(at.x, at.y - 70, exit.label, {
          fontFamily: "Nunito, sans-serif",
          fontSize: "12px",
          color: "#20302b",
          backgroundColor: "#fffff0",
          padding: { x: 5, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(at.y + 0.5);
    }
  }

  /** Wildlife layer: deterministic species drawn at their authored posts. */
  private renderWildlife(): void {
    for (const definition of wildlifeForRegion(this.map.regionId)) {
      const at = this.project(definition.x, definition.y);
      const actor = createWildlifeActor(this, definition, at);
      if (definition.interactive) {
        const hit = this.add
          .circle(0, -8, 17, 0xffffff, 0.001)
          .setInteractive({ useHandCursor: true })
          .on("pointerup", () => this.observeWildlife(definition))
          .on("pointerdown", (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event?: Event) => {
            event?.stopPropagation?.();
          });
        actor.container.add(hit);
      }
      this.wildlifeActors.push(actor);
    }
  }

  private updateWildlife(time: number, delta: number): void {
    const frozen = this.paused || this.dialogueOpen || this.restarting || this.reducedMotion;
    for (const actor of this.wildlifeActors) {
      stepWildlife(actor, time, delta, frozen);
      const at = this.project(actor.x, actor.y);
      actor.container.setPosition(at.x, at.y).setDepth(at.y);
    }
  }

  /**
   * Persistent world consequences: one structure per committed choice,
   * reconstructed from `regionStates` (the single source of truth). Safe to
   * call repeatedly — the previous structure is always destroyed first, so a
   * live update can never stack duplicate objects.
   */
  private renderWorldConsequences(): void {
    this.destroyConsequenceObjects();
    const storyState = useGameStore.getState().storyMode;
    const effect = resolveStoryWorldEffect(this.map.regionId, storyState);
    this.lastConsequenceState = effect?.state ?? null;
    if (!effect) return;
    const anchor =
      this.map.interactables.find((item) => item.id === effect.anchorId) ??
      this.map.landmarks.find((item) => item.id === effect.anchorId);
    if (!anchor) return;
    const at = this.project(anchor.x, anchor.y);
    const g = this.add.graphics().setDepth(at.y + 0.2);
    // Draw offset so the structure sits beside the anchor, not on top of it.
    const drawn = drawWorldConsequence(g, effect.state, at.x + 34, at.y + 4);
    if (!drawn) {
      g.destroy();
      return;
    }
    this.consequenceObjects.push(g);
    if (!this.reducedMotion) {
      g.setAlpha(0);
      this.tweens.add({ targets: g, alpha: 1, duration: 380 });
    }
  }

  private destroyConsequenceObjects(): void {
    for (const object of this.consequenceObjects) {
      try {
        this.tweens.killTweensOf(object);
        object.destroy();
      } catch {
        // Scene torn down; the display list is already gone.
      }
    }
    this.consequenceObjects = [];
  }

  /** Live rebuild hook: only redraws structures when the resolved variant changed. */
  private syncWorldConsequences(): void {
    // Collected items leave the world immediately (works for both the E-key
    // pickup and the document viewer's save-to-journal button).
    const collected = new Set(useGameStore.getState().storyMode.collectedItemIds);
    for (const record of this.map.interactables) {
      if (record.kind !== "collect" || !record.collectibleId) continue;
      if (collected.has(record.collectibleId) && this.collectibleObjects.has(record.id)) {
        this.removeCollectibleVisual(record.id, record.collectibleId);
        if (this.target?.id === record.id) this.target = null;
      }
    }
    const effect = resolveStoryWorldEffect(this.map.regionId, useGameStore.getState().storyMode);
    const next = effect?.state ?? null;
    if (next === this.lastConsequenceState && this.consequenceObjects.length > 0) return;
    if (next === this.lastConsequenceState && next === null) return;
    this.renderWorldConsequences();
  }

  private createAtmosphere(): void {
    const camera = this.cameras.main;
    this.ambientOverlay = this.add
      .image(camera.width / 2, camera.height / 2, ensureAmbientTexture(this))
      .setScrollFactor(0)
      .setDepth(2050)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.layoutAmbient(camera.width, camera.height);

    if (this.reducedMotion) return;

    const bounds = this.projection
      ? projectedBounds(this.projection, this.map.cols, this.map.rows, 160)
      : { x: 0, y: 0, width: this.map.cols * this.map.tileSize, height: this.map.rows * this.map.tileSize };
    const emitter = this.add.particles(0, 0, ensureLeafTexture(this, this.map.palette), {
      x: { min: bounds.x, max: bounds.x + bounds.width },
      y: bounds.y,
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
    this.player = { x: spawn.x, y: spawn.y };
    const accent = getStoryCharacter("player")?.accent ?? "#3f7a52";
    const at = this.project(this.player.x, this.player.y);
    this.playerActor = createActor(this, at.x, at.y, lookForCharacter("player", accent), spawn.facing);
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

  /**
   * Click / tap-to-move on empty ground. Screen point → logical world point →
   * nearest walkable tile → shared A* route. The route feeds the *same*
   * movement engine as keyboard/joystick; it is not a second system.
   * `ponytail:` silent route; add a tap marker if playtesting asks for one.
   */
  private bindTapToMove(): void {
    const onPointerDown = (pointer: Phaser.Input.Pointer): void => {
      if (!this.projection || this.paused || this.restarting || this.dialogueOpen || this.interacting) return;
      const logical = screenToWorld(this.projection, pointer.worldX, pointer.worldY);
      const tileX = Math.floor(logical.x / this.map.tileSize);
      const tileY = Math.floor(logical.y / this.map.tileSize);
      const goal = nearestWalkableTile(this.map, tileX, tileY, 4);
      if (!goal) return;
      const start = {
        x: Math.floor(this.player.x / this.map.tileSize),
        y: Math.floor(this.player.y / this.map.tileSize),
      };
      const route = planTapRoute(
        { isWalkable: makeTileWalkable(this.map) },
        start,
        goal,
        this.map.cols,
        this.map.rows,
      );
      if (!route || route.length === 0) return;
      const half = this.map.tileSize / 2;
      this.tapRoute = route.map((point) => ({
        x: point.x * this.map.tileSize + half,
        y: point.y * this.map.tileSize + half,
      }));
    };
    this.input.on("pointerdown", onPointerDown);
    this.cleanup.push(() => this.input.off("pointerdown", onPointerDown));
  }

  private setupCamera(): void {
    const camera = this.cameras.main;
    const bounds: IsoBounds = this.projection
      ? projectedBounds(this.projection, this.map.cols, this.map.rows, 160)
      : { x: 0, y: 0, width: this.map.cols * this.map.tileSize, height: this.map.rows * this.map.tileSize };
    camera.setBounds(bounds.x, bounds.y, bounds.width, bounds.height);
    camera.centerOn(this.playerActor.container.x, this.playerActor.container.y);
    camera.startFollow(this.playerActor.container, true, 0.12, 0.12);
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
    const rawX = this.touch.x !== 0 ? this.touch.x : keyboardX;
    const rawY = this.touch.y !== 0 ? this.touch.y : keyboardY;

    let worldX = 0;
    let worldY = 0;
    if (rawX !== 0 || rawY !== 0) {
      // Manual input is screen-relative: "up" walks up the screen. The inverse
      // iso transform converts it to the logical world axes.
      this.tapRoute = [];
      const world = screenDirectionToWorld(rawX, rawY);
      worldX = world.x;
      worldY = world.y;
    } else if (this.tapRoute.length > 0) {
      const point = this.tapRoute[0];
      const dx = point.x - this.player.x;
      const dy = point.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) {
        this.tapRoute.shift();
        if (this.tapRoute.length === 0) {
          this.playerActor.setMoving(false);
          return;
        }
      } else {
        worldX = dx / dist;
        worldY = dy / dist;
      }
    }

    const move = normalizeMoveInput(worldX, worldY, this.facing);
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
      // otherwise the selected interactable or nearby wildlife.
      if (this.targetExit) this.enterExit(this.targetExit);
      else if (this.targetWildlife) this.observeWildlife(this.targetWildlife);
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

    // Screen-constant walking speed: iso is not conformal, so a unit world
    // direction projects to a different screen length.
    const screenScale = worldDirectionScreenScale(move.x, move.y) || 1;
    const step =
      (Math.min(delta, MAX_FRAME_STEP_MS) / 1000) *
      (SPEED / screenScale) *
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
    const collected = new Set(storyState.collectedItemIds);
    for (const item of this.map.interactables) {
      // A saved collectible has no world object any more, so it can never be
      // targeted (or re-collected) after a reload or a region re-entry.
      if (item.kind === "collect" && item.collectibleId && collected.has(item.collectibleId)) continue;
      if (!evaluateStoryConditions(storyState, item.conditions)) continue;
      const pos = this.livePosition(item);
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, pos.x, pos.y);
      if (distance <= INTERACT_RADIUS && distance < bestDistance) {
        best = item;
        bestDistance = distance;
      }
    }
    const bestPos = best ? this.livePosition(best) : null;
    // Wildlife only competes when no story interactable is closer: a mandatory
    // NPC/inspect/collect must never lose its prompt to a passing butterfly.
    let bestWildlife: StoryWildlifeDefinition | null = null;
    for (const actor of this.wildlifeActors) {
      if (!actor.definition.interactive) continue;
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, actor.x, actor.y);
      if (distance <= INTERACT_RADIUS && distance < bestDistance) {
        best = null;
        bestWildlife = actor.definition;
        bestDistance = distance;
      }
    }
    const wildlifePos = bestWildlife ? this.wildlifePosition(bestWildlife.id) : null;
    const bestKey =
      bestWildlife && wildlifePos
        ? `wildlife:${bestWildlife.id}`
        : best && bestPos
          ? `${best.id}:${Math.round(bestPos.x)}:${Math.round(bestPos.y)}`
          : null;
    if (bestKey !== null && bestKey === this.targetId) return;
    this.setInteractionTarget(
      bestWildlife
        ? { id: `wildlife:${bestWildlife.id}`, label: bestWildlife.species, prompt: bestWildlife.prompt, kind: "wildlife" }
        : best
          ? { id: best.id, label: best.label, prompt: best.prompt, kind: best.kind }
          : { id: null, label: "", prompt: "", kind: null },
      null,
      best,
      bestWildlife ? wildlifePos : null,
    );
  }

  /** Live logical position of an interactive wildlife actor. */
  private wildlifePosition(id: string): { x: number; y: number } | null {
    const actor = this.wildlifeActors.find((entry) => entry.definition.id === id);
    return actor ? { x: actor.x, y: actor.y } : null;
  }

  /** Observe an animal: records the species idempotently (reuses discovery ids). */
  private observeWildlife(definition: StoryWildlifeDefinition): void {
    if (this.interacting || this.paused || this.restarting || this.dialogueOpen) return;
    const actor = this.wildlifeActors.find((entry) => entry.definition.id === definition.id);
    if (actor) {
      const dx = actor.x - this.player.x;
      const dy = actor.y - this.player.y;
      const face: Facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
      this.facing = face;
      this.playerActor.setFacing(face);
      this.playerActor.react();
    }
    this.interacting = true;
    gameBridge.emit(GAME_EVENTS.STORY_WILDLIFE_OBSERVED, {
      wildlifeId: definition.id,
      species: definition.species,
      observation: definition.observation,
    });
    this.time.delayedCall(180, () => {
      this.interacting = false;
    });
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
    wildlifePosition: { x: number; y: number } | null = null,
  ): void {
    const position = exit ? { x: exit.x, y: exit.y } : item ? this.livePosition(item) : wildlifePosition;
    const key =
      payload.kind === "wildlife"
        ? payload.id
        : payload.id && position
          ? `${payload.id}:${Math.round(position.x)}:${Math.round(position.y)}:${payload.kind}`
          : null;
    if (key === this.targetId) return;
    this.targetId = key;
    this.targetExit = exit;
    this.target = item;
    this.targetWildlife = wildlifePosition
      ? this.wildlifeActors.find((entry) => `wildlife:${entry.definition.id}` === payload.id)?.definition ?? null
      : null;
    if (payload.id && position && this.prompt) {
      const at = this.project(position.x, position.y);
      this.prompt.setText(`E — ${payload.prompt}`).setPosition(at.x, at.y - 65).setVisible(true);
    } else {
      this.prompt?.setVisible(false);
    }
    gameBridge.emit(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, payload);
  }

  private interact(item: Interactable | null): void {
    if (!item || this.interacting || this.paused || this.restarting || this.dialogueOpen) return;
    // A collected item is no longer in the world; refuse it even if a stale
    // reference survived (defence in depth against double-collection).
    if (
      item.kind === "collect" &&
      item.collectibleId &&
      useGameStore.getState().storyMode.collectedItemIds.includes(item.collectibleId)
    ) {
      this.removeCollectibleVisual(item.id, item.collectibleId);
      return;
    }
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
    this.tapRoute = [];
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
   * pulsing destination pin. Payload positions are logical world pixels; the
   * scene projects them for display only.
   */
  private showNavMarker(payload: StorySetNavTargetPayload): void {
    const state = payload.state ?? "path";
    const at = this.project(payload.x, payload.y);
    // Re-render only when the same target keeps a plain path state; every
    // other transition rebuilds so no old label/ring/tween survives.
    if (this.navTargetId === payload.targetId && this.navMarker && state === "path" && this.navObjectiveId === (payload.objectiveId ?? null)) {
      this.navMarker.setPosition(at.x, at.y);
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
        .circle(at.x, at.y, 26, 0xe5bc50, 0)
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
      .container(at.x, at.y, [pin, label])
      .setDepth(1850);

    this.drawRoute(payload.route);
    if (this.reducedMotion) return;
    this.tweens.add({ targets: this.navMarker, y: at.y - 6, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  /** Soft gold route line + arrow ticks between projected waypoints. */
  private drawRoute(route?: Array<{ x: number; y: number }>): void {
    if (!route || route.length < 2) return;
    if (!this.navRoute) {
      this.navRoute = this.add.graphics().setDepth(1820);
    }
    const points = route.map((point) => this.project(point.x, point.y));
    const g = this.navRoute;
    g.clear();
    g.lineStyle(9, 0xfff3c4, 0.22);
    g.beginPath();
    g.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) g.lineTo(points[i].x, points[i].y);
    g.strokePath();
    g.lineStyle(3, 0xe5bc50, 0.85);
    g.beginPath();
    g.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) g.lineTo(points[i].x, points[i].y);
    g.strokePath();
    // Direction ticks along each segment.
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1];
      const b = points[i];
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
    const projection = this.projection;
    drawCollisionDebugOverlay(g, {
      blockers: this.blockers,
      bridges: storyBridgePixels(this.map),
      player: this.player,
      footHalfWidth: FOOT_HALF_WIDTH,
      footHalfHeight: FOOT_HALF_HEIGHT,
      map: this.map,
      project: projection ? (x, y) => worldToScreen(projection, x, y) : undefined,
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
    this.tapRoute = [];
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
        this.tapRoute = [];
      }),
      gameBridge.on(GAME_EVENTS.STORY_DIALOGUE_CLOSE, () => {
        this.dialogueOpen = false;
      }),
      gameBridge.on(GAME_EVENTS.STORY_REQUEST_INTERACT, () => {
        if (this.restarting || this.paused || this.dialogueOpen) return;
        if (this.targetExit) this.enterExit(this.targetExit);
        else if (this.targetWildlife) this.observeWildlife(this.targetWildlife);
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
    this.unsubStoryState?.();
    this.unsubStoryState = null;
    // Destroy (not just forget) navigation + debug visuals so a restarted or
    // reused scene can never inherit markers, routes, rings, or the grid.
    this.clearNavMarker();
    this.navRevision = 0;
    this.resetDebugOverlay();
    this.destroyConsequenceObjects();
    for (const record of this.collectibleObjects.values()) {
      try {
        this.tweens.killTweensOf(record.container);
        if (record.label) record.label.destroy();
        record.container.destroy(true);
      } catch {
        // Already destroyed with the scene.
      }
    }
    this.collectibleObjects.clear();
    for (const actor of this.wildlifeActors) {
      try {
        actor.destroy();
      } catch {
        // Already destroyed with the scene.
      }
    }
    this.wildlifeActors = [];
    this.lastConsequenceState = null;
    this.npcActors = [];
    this.npcAmbients = [];
    this.tapRoute = [];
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
