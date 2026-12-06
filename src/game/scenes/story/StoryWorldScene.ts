import Phaser from "phaser";
import { getStoryRegionMap, type StoryBlock, type StoryRegionMap } from "@/data/story-mode/regionMaps";
import { getActiveStoryRegion, setActiveStoryRegion } from "@/game/config/storyRegionRegistry";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS, type StoryFacingPayload, type StoryInteractionPayload } from "@/game/bridge/events";
import { attachKeyboardFocusGuard } from "@/game/input/keyboardFocusGuard";
import { evaluateStoryConditions } from "@/engine/story-mode/storyConditionEvaluator";
import { useGameStore } from "@/stores/gameStore";

const SPEED = 190;
const PLAYER_RADIUS = 11;
const INTERACT_RADIUS = 58;
type Facing = StoryFacingPayload;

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
  private interacting = false;
  private targetId: string | null = null;
  private target: StoryRegionMap["interactables"][number] | null = null;
  private used = new Set<string>();
  private seenZones = new Set<string>();
  private seenExits = new Set<string>();
  private blockers: Phaser.Geom.Rectangle[] = [];
  private cleanup: Array<() => void> = [];
  private prompt: Phaser.GameObjects.Text | null = null;
  private pauseLayer: Phaser.GameObjects.Container | null = null;
  private spawnOverride: { x: number; y: number; facing: Facing } | null = null;

  constructor() { super({ key: SCENE_KEYS.STORY_WORLD }); }

  init(data: { regionId?: string; episodeId?: string; spawn?: { x: number; y: number; facing: Facing } } = {}): void {
    if (data.regionId) setActiveStoryRegion(data.regionId, data.episodeId ?? "ep-prologue");
    this.spawnOverride = data.spawn ?? null;
  }

  create(): void {
    this.cleanupRun();
    this.used.clear(); this.seenZones.clear(); this.seenExits.clear(); this.paused = false; this.interacting = false;
    const active = getActiveStoryRegion();
    this.map = getStoryRegionMap(active.regionId) ?? (getStoryRegionMap("greenhaven-village") as StoryRegionMap);
    this.drawMap(); this.createPlayer(); this.createPrompt(); this.createInput(); this.bindBridge(); this.setupCamera();
    gameBridge.emit(GAME_EVENTS.STORY_SCENE_READY, { regionId: this.map.regionId, episodeId: this.map.episodeId });
    gameBridge.emit(GAME_EVENTS.STORY_REGION_CHANGED, { regionId: this.map.regionId, episodeId: this.map.episodeId });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupRun());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanupRun());
  }

  update(_: number, delta: number): void {
    if (this.paused) return;
    this.move(delta); this.updateTarget(); this.updateZones(); this.updateExits();
  }

  private drawMap(): void {
    const { tileSize, cols, rows, palette } = this.map;
    const g = this.add.graphics();
    g.fillStyle(palette.ground).fillRect(0, 0, cols * tileSize, rows * tileSize);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if ((x + y) % 5 === 0) g.fillStyle(palette.groundAlt, .18).fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
    }
    g.fillStyle(palette.path, .65).fillRect(0, Math.floor(rows / 2) * tileSize - tileSize, cols * tileSize, tileSize * 2);
    for (const water of this.map.water) this.drawBlock(g, water, palette.water);
    for (const block of this.map.blockers) {
      this.drawBlock(g, block, block.kind === "tree" ? 0x4f8f5a : block.kind === "building" ? palette.wall : 0x69645c);
      this.blockers.push(new Phaser.Geom.Rectangle(block.x * tileSize, block.y * tileSize, block.w * tileSize, block.h * tileSize));
    }
    this.renderInteractables();
    for (const exit of this.map.exits) {
      const e = this.add.circle(exit.x, exit.y, 22, palette.accent, .45).setDepth(exit.y);
      this.tweens.add({ targets: e, alpha: .85, duration: 800, yoyo: true, repeat: -1 });
      this.add.text(exit.x, exit.y - 34, exit.label, { fontFamily: "Nunito, sans-serif", fontSize: "12px", color: "#20302b", backgroundColor: "#fffff0", padding: { x: 5, y: 3 } }).setOrigin(.5).setDepth(exit.y + 1);
    }
    this.add.text(16, 14, `${this.map.ambient} · Placeholder art`, { fontFamily: "Nunito, sans-serif", fontSize: "13px", color: "#20302b", backgroundColor: "#fffff0", padding: { x: 8, y: 5 } }).setScrollFactor(0).setDepth(999);
  }

  private drawBlock(g: Phaser.GameObjects.Graphics, block: StoryBlock, color: number): void {
    const s = this.map.tileSize; const x = block.x * s; const y = block.y * s;
    g.fillStyle(color, block.kind === "water" ? .88 : 1).fillRoundedRect(x + 2, y + 2, block.w * s - 4, block.h * s - 4, block.kind === "tree" ? 16 : 5);
    if (block.kind === "water") g.lineStyle(2, 0xe5fbff, .6).lineBetween(x + 7, y + s / 2, x + block.w * s - 7, y + s / 2);
  }

  private renderInteractables(): void {
    for (const item of this.map.interactables) {
      const color = item.kind === "npc" ? 0xe0a33e : item.kind === "collect" ? 0x9a70c7 : 0x4f8fb0;
      const icon = this.add.circle(item.x, item.y - 10, item.kind === "npc" ? 16 : 12, color).setDepth(item.y);
      const label = this.add.text(item.x, item.y - 38, item.label, { fontFamily: "Nunito, sans-serif", fontSize: "12px", color: "#20302b", backgroundColor: "#fffff0", padding: { x: 4, y: 2 } }).setOrigin(.5).setDepth(item.y + 1);
      icon.setInteractive({ useHandCursor: true }).on("pointerup", () => { if (!this.paused) this.interact(item); });
      void label;
    }
  }

  private createPlayer(): void {
    const s = this.map.tileSize;
    const checkpoint = useGameStore.getState().storyMode.checkpoint;
    const spawn = this.spawnOverride ?? (checkpoint?.regionId === this.map.regionId ? checkpoint.playerPosition : null) ?? { x: this.map.spawn.tileX * s + s / 2, y: this.map.spawn.tileY * s + s / 2, facing: this.map.spawn.facing };
    this.facing = spawn.facing;
    this.playerArt = this.add.graphics(); this.player = this.add.container(spawn.x, spawn.y, [this.playerArt]).setDepth(spawn.y);
    this.drawPlayer();
  }

  private drawPlayer(): void {
    const g = this.playerArt; g.clear();
    g.fillStyle(0x223f65).fillCircle(0, -10, 11); g.fillStyle(0xf0bb8d).fillCircle(0, -23, 8);
    g.fillStyle(0x2d6c4a).fillRect(-9, -2, 18, 13); g.fillStyle(0x20302b).fillRect(-9, 11, 7, 9).fillRect(2, 11, 7, 9);
    const eye = this.facing === "left" ? -3 : this.facing === "right" ? 3 : 0; g.fillStyle(0x20302b).fillCircle(eye, -24, 1.5);
  }

  private createPrompt(): void { this.prompt = this.add.text(0, 0, "", { fontFamily: "Nunito, sans-serif", fontSize: "13px", fontStyle: "bold", color: "#20302b", backgroundColor: "#fff7d6", padding: { x: 9, y: 5 } }).setOrigin(.5).setDepth(900).setVisible(false); }

  private createInput(): void {
    const keyboard = this.input.keyboard; if (!keyboard) return;
    this.cursors = keyboard.createCursorKeys(); this.keys = keyboard.addKeys("W,A,S,D,E,SPACE,ENTER,J") as Record<string, Phaser.Input.Keyboard.Key>;
    keyboard.on("keydown-ESC", () => gameBridge.emit(this.paused ? GAME_EVENTS.STORY_RESUME_GAME : GAME_EVENTS.STORY_PAUSE_GAME, {}));
    this.cleanup.push(attachKeyboardFocusGuard(keyboard));
  }

  private setupCamera(): void { const c = this.cameras.main; c.setBounds(0, 0, this.map.cols * this.map.tileSize, this.map.rows * this.map.tileSize); c.startFollow(this.player, true, .12, .12); c.setZoom(Phaser.Math.Clamp(Math.min(this.scale.width / 760, this.scale.height / 520), .72, 1.25)); }

  private move(delta: number): void {
    let x = this.touch.x || (Number(Boolean(this.cursors?.right.isDown || this.keys?.D.isDown)) - Number(Boolean(this.cursors?.left.isDown || this.keys?.A.isDown)));
    let y = this.touch.y || (Number(Boolean(this.cursors?.down.isDown || this.keys?.S.isDown)) - Number(Boolean(this.cursors?.up.isDown || this.keys?.W.isDown)));
    if (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.E)) this.interact(this.target);
    if (x === 0 && y === 0) return;
    const len = Math.hypot(x, y); x /= len; y /= len;
    if (Math.abs(x) > Math.abs(y)) this.facing = x > 0 ? "right" : "left"; else this.facing = y > 0 ? "down" : "up";
    const step = Math.min(delta, 50) / 1000 * SPEED;
    if (this.canStand(this.player.x + x * step, this.player.y)) this.player.x += x * step;
    if (this.canStand(this.player.x, this.player.y + y * step)) this.player.y += y * step;
    this.player.setDepth(this.player.y); this.drawPlayer();
  }

  private canStand(x: number, y: number): boolean {
    const bounds = new Phaser.Geom.Rectangle(PLAYER_RADIUS, PLAYER_RADIUS, this.map.cols * this.map.tileSize - PLAYER_RADIUS * 2, this.map.rows * this.map.tileSize - PLAYER_RADIUS * 2);
    if (!bounds.contains(x, y)) return false;
    return !this.blockers.some((block) => Phaser.Geom.Rectangle.Contains(block, x, y));
  }

  private updateTarget(): void {
    let best: StoryRegionMap["interactables"][number] | null = null; let score = Number.POSITIVE_INFINITY;
    for (const item of this.map.interactables) {
      if (item.oneTime && this.used.has(item.id)) continue;
      if (!evaluateStoryConditions(useGameStore.getState().storyMode, item.conditions)) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
      if (d <= INTERACT_RADIUS && d < score) { best = item; score = d; }
    }
    if (best?.id === this.targetId) return;
    this.target = best; this.targetId = best?.id ?? null;
    if (best && this.prompt) { this.prompt.setText(`E — ${best.prompt}`).setPosition(best.x, best.y - 65).setVisible(true); } else this.prompt?.setVisible(false);
    gameBridge.emit(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, best ? { id: best.id, label: best.label, prompt: best.prompt, kind: best.kind } : { id: null, label: "", prompt: "", kind: null });
  }

  private interact(item: StoryRegionMap["interactables"][number] | null): void {
    if (!item || this.interacting || this.paused) return;
    const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y); if (d > INTERACT_RADIUS + 5) return;
    this.interacting = true; this.used.add(item.id);
    const payload: StoryInteractionPayload = { id: item.id, objectId: item.id, kind: item.kind, characterId: item.characterId, dialogueId: item.dialogueId, collectibleId: item.collectibleId };
    gameBridge.emit(GAME_EVENTS.STORY_INTERACTION_REQUESTED, payload);
    // React resets pause after dialogue; this lock only avoids duplicate same-frame interaction.
    this.time.delayedCall(180, () => { this.interacting = false; });
  }

  private updateZones(): void {
    for (const zone of this.map.discoveryZones) {
      if (this.seenZones.has(zone.id) || Phaser.Math.Distance.Between(this.player.x, this.player.y, zone.x, zone.y) > zone.radius) continue;
      this.seenZones.add(zone.id); gameBridge.emit(GAME_EVENTS.STORY_LOCATION_DISCOVERED, { locationId: zone.id, label: zone.label });
    }
  }

  private updateExits(): void {
    for (const exit of this.map.exits) {
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, exit.x, exit.y) > exit.radius) { this.seenExits.delete(exit.id); continue; }
      if (this.seenExits.has(exit.id)) continue;
      this.seenExits.add(exit.id);
      if (!evaluateStoryConditions(useGameStore.getState().storyMode, exit.requires)) continue;
      gameBridge.emit(GAME_EVENTS.STORY_EXIT_ENTERED, { exitId: exit.id, label: exit.label, toRegionId: exit.toRegionId, toEpisodeId: exit.toEpisodeId });
    }
  }

  private setPaused(value: boolean): void {
    this.paused = value; this.touch = { x: 0, y: 0 };
    if (!this.pauseLayer) {
      const bg = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x20302b, .58).setOrigin(0);
      const text = this.add.text(this.scale.width / 2, this.scale.height / 2, "Jeda", { fontFamily: "Baloo 2, sans-serif", fontSize: "32px", color: "#fffff0" }).setOrigin(.5);
      this.pauseLayer = this.add.container(0, 0, [bg, text]).setScrollFactor(0).setDepth(1000);
    }
    this.pauseLayer.setVisible(value);
  }

  private bindBridge(): void {
    this.cleanup.push(
      gameBridge.on(GAME_EVENTS.STORY_PAUSE_GAME, () => this.setPaused(true)),
      gameBridge.on(GAME_EVENTS.STORY_RESUME_GAME, () => this.setPaused(false)),
      gameBridge.on(GAME_EVENTS.STORY_REQUEST_INTERACT, () => this.interact(this.target)),
      gameBridge.on(GAME_EVENTS.PLAYER_INPUT, (payload) => { this.touch = { x: Number(payload.axisX) || ((payload.right ? 1 : 0) - (payload.left ? 1 : 0)), y: Number(payload.axisY) || ((payload.down ? 1 : 0) - (payload.up ? 1 : 0)) }; }),
      gameBridge.on(GAME_EVENTS.STORY_SET_REGION, (payload) => { setActiveStoryRegion(payload.regionId, payload.episodeId); this.scene.restart({ regionId: payload.regionId, episodeId: payload.episodeId, spawn: payload.spawn }); }),
    );
  }

  private cleanupRun(): void { for (const fn of this.cleanup) fn(); this.cleanup = []; }
}
