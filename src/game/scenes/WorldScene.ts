import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { GAME_PALETTE as C } from "@/game/config/palette";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import type { InteractablePayload } from "@/game/bridge/events";
import type { InteractableType } from "@/types";

interface InteractableSpec {
  id: string;
  type: InteractableType;
  label: string;
  x: number;
  y: number;
  color: number;
}

interface InteractableView {
  spec: InteractableSpec;
  body: Phaser.GameObjects.Arc | Phaser.GameObjects.Rectangle;
  caption: Phaser.GameObjects.Text;
  visited: boolean;
}

const DESIGN_WIDTH = 960;
const DESIGN_HEIGHT = 540;
const INTERACT_RADIUS = 68;
const PLAYER_SPEED = 0.24; // px per millisecond

/**
 * Placeholder explorable world. Proves the React <-> Phaser loop:
 * the player moves with WASD/arrows, inspects interactables with E or a click,
 * and the scene emits events that React turns into UI.
 *
 * Phaser owns only transient render state (positions, highlights, pause flag).
 * No domain state (budget, indicators, progress) lives here.
 */
export class WorldScene extends Phaser.Scene {
  private player: Phaser.GameObjects.Rectangle | null = null;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: Record<string, Phaser.Input.Keyboard.Key> | null = null;
  private interactables: InteractableView[] = [];
  private nearbyId: string | null = null;
  private prompt: Phaser.GameObjects.Text | null = null;
  private pauseOverlay: Phaser.GameObjects.Container | null = null;
  private paused = false;
  private cleanupFns: Array<() => void> = [];

  constructor() {
    super({ key: SCENE_KEYS.WORLD });
  }

  create(): void {
    this.drawEnvironment();
    this.createInteractables();
    this.createPlayer();
    this.createInput();
    this.createHud();
    this.bindBridge();
  }

  update(_time: number, delta: number): void {
    if (!this.player || !this.cursors || !this.keys || this.paused) {
      return;
    }

    const left = this.cursors.left.isDown || this.keys.A.isDown;
    const right = this.cursors.right.isDown || this.keys.D.isDown;
    const up = this.cursors.up.isDown || this.keys.W.isDown;
    const down = this.cursors.down.isDown || this.keys.S.isDown;

    let vx = (right ? 1 : 0) - (left ? 1 : 0);
    let vy = (down ? 1 : 0) - (up ? 1 : 0);

    if (vx !== 0 || vy !== 0) {
      const length = Math.hypot(vx, vy);
      vx /= length;
      vy /= length;
      this.player.x = Phaser.Math.Clamp(
        this.player.x + vx * PLAYER_SPEED * delta,
        36,
        DESIGN_WIDTH - 36,
      );
      this.player.y = Phaser.Math.Clamp(
        this.player.y + vy * PLAYER_SPEED * delta,
        96,
        DESIGN_HEIGHT - 32,
      );
    }

    this.updateProximity();

    if (Phaser.Input.Keyboard.JustDown(this.keys.E)) {
      this.interact(this.nearbyId);
    }
  }

  // --- setup -------------------------------------------------------------

  private drawEnvironment(): void {
    this.add.rectangle(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT, C.grass).setOrigin(0);
    this.add.rectangle(0, 0, DESIGN_WIDTH, 150, C.sky).setOrigin(0);
    // River band
    this.add.rectangle(0, 150, DESIGN_WIDTH, 70, C.river).setOrigin(0);
    // Paths
    this.add.rectangle(120, 260, 40, 260, C.path).setOrigin(0.5);
    this.add.rectangle(760, 300, 40, 220, C.path).setOrigin(0.5);
    // Buildings
    this.addBuilding(180, 380, C.building, C.buildingRoof);
    this.addBuilding(300, 430, C.building, C.buildingRoof);
    this.addBuilding(700, 420, C.building, C.buildingRoof);
    this.addBuilding(840, 360, C.building, C.buildingRoof);
    // Trees
    this.addTree(480, 400);
    this.addTree(560, 470);
    this.addTree(60, 300);

    this.add
      .text(DESIGN_WIDTH / 2, 20, "Nusantara Valley — Distrik Sungai (prototipe)", {
        fontFamily: "Baloo 2, sans-serif",
        fontSize: "22px",
        color: "#253f31",
      })
      .setOrigin(0.5, 0);
  }

  private addBuilding(x: number, y: number, wall: number, roof: number): void {
    this.add.rectangle(x, y, 96, 76, wall).setStrokeStyle(2, C.ink, 0.4);
    this.add.triangle(x, y - 54, 0, 24, 48, 0, 96, 24, roof).setStrokeStyle(2, C.ink, 0.4);
  }

  private addTree(x: number, y: number): void {
    this.add.rectangle(x, y + 14, 10, 26, 0x8a5a2b);
    this.add.circle(x, y - 12, 26, C.grassDark);
    this.add.circle(x - 16, y + 2, 18, C.leaf);
    this.add.circle(x + 16, y + 2, 18, C.leaf);
  }

  private createInteractables(): void {
    const specs: InteractableSpec[] = [
      { id: "npc-bu-sari", type: "npc", label: "Bu Sari (warga sungai)", x: 300, y: 210, color: C.forest },
      { id: "clue-drain", type: "clue", label: "Saluran air", x: 620, y: 200, color: C.water },
      { id: "knowledge-eco", type: "knowledge", label: "Papan pengetahuan ECO", x: 470, y: 480, color: C.yellow },
    ];

    this.interactables = specs.map((spec) => {
      const body =
        spec.type === "npc"
          ? this.add.circle(spec.x, spec.y, 24, spec.color).setStrokeStyle(2, C.ink, 0.5)
          : this.add
              .rectangle(spec.x, spec.y, spec.type === "clue" ? 64 : 52, spec.type === "clue" ? 34 : 40, spec.color)
              .setStrokeStyle(2, C.ink, 0.5);

      const caption = this.add
        .text(spec.x, spec.y + 38, spec.label, {
          fontFamily: "Nunito, sans-serif",
          fontSize: "13px",
          color: "#253f31",
          backgroundColor: "rgba(255,255,251,0.86)",
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5, 0);

      body.setInteractive({ useHandCursor: true });
      const view: InteractableView = { spec, body, caption, visited: false };
      body.on("pointerdown", () => this.moveToAndInteract(view));
      return view;
    });
  }

  private createPlayer(): void {
    this.player = this.add.rectangle(140, 320, 30, 40, C.forest).setStrokeStyle(3, C.ink, 0.7);
    this.add.circle(140, 296, 12, 0xf2c9a0).setStrokeStyle(2, C.ink, 0.6);
    this.tweens.add({
      targets: this.player,
      scaleY: 0.96,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  private createInput(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) {
      return;
    }
    this.cursors = keyboard.createCursorKeys();
    this.keys = keyboard.addKeys("W,A,S,D,E") as Record<string, Phaser.Input.Keyboard.Key>;
  }

  private createHud(): void {
    this.prompt = this.add
      .text(DESIGN_WIDTH / 2, DESIGN_HEIGHT - 26, "", {
        fontFamily: "Nunito, sans-serif",
        fontSize: "14px",
        color: "#253f31",
      })
      .setOrigin(0.5);

    const overlay = this.add.rectangle(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT, 0x164a32, 0.45).setOrigin(0);
    const label = this.add
      .text(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, "Jeda — dunia dihentikan", {
        fontFamily: "Baloo 2, sans-serif",
        fontSize: "26px",
        color: "#fffffb",
      })
      .setOrigin(0.5);
    this.pauseOverlay = this.add.container(0, 0, [overlay, label]).setVisible(false).setDepth(10);
  }

  private bindBridge(): void {
    this.cleanupFns.push(
      gameBridge.on(GAME_EVENTS.PAUSE_GAME, () => this.setPaused(true)),
      gameBridge.on(GAME_EVENTS.RESUME_GAME, () => this.setPaused(false)),
      gameBridge.on(GAME_EVENTS.SET_GAME_STATE, (payload) => {
        if (typeof payload.paused === "boolean") {
          this.setPaused(payload.paused);
        }
      }),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);
  }

  // --- behavior ----------------------------------------------------------

  private handleShutdown(): void {
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
  }

  private setPaused(paused: boolean): void {
    this.paused = paused;
    this.pauseOverlay?.setVisible(paused);
    if (this.prompt) {
      this.prompt.setVisible(!paused);
    }
  }

  private updateProximity(): void {
    if (!this.player || !this.prompt) {
      return;
    }

    let nearest: InteractableView | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const view of this.interactables) {
      const distance = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        view.spec.x,
        view.spec.y,
      );
      const isNear = distance <= INTERACT_RADIUS;
      view.body.setScale(isNear ? 1.12 : 1);
      view.body.setStrokeStyle(isNear ? 3 : 2, isNear ? C.forest : C.ink, isNear ? 1 : 0.5);
      if (isNear && distance < nearestDistance) {
        nearest = view;
        nearestDistance = distance;
      }
    }

    this.nearbyId = nearest ? nearest.spec.id : null;
    this.prompt.setText(
      nearest ? `Tekan E untuk memeriksa: ${nearest.spec.label}` : "Gunakan WASD / panah untuk menjelajah.",
    );
  }

  private moveToAndInteract(view: InteractableView): void {
    if (!this.player || this.paused) {
      return;
    }
    const targetX = view.spec.x - 46;
    const targetY = view.spec.y + 8;
    this.tweens.add({
      targets: this.player,
      x: Phaser.Math.Clamp(targetX, 36, DESIGN_WIDTH - 36),
      y: Phaser.Math.Clamp(targetY, 96, DESIGN_HEIGHT - 32),
      duration: 260,
      ease: "Sine.easeOut",
      onComplete: () => {
        this.updateProximity();
        this.interact(view.spec.id);
      },
    });
  }

  private interact(id: string | null): void {
    if (!id) {
      return;
    }
    const view = this.interactables.find((item) => item.spec.id === id);
    if (!view) {
      return;
    }

    const firstVisit = !view.visited;
    view.visited = true;
    view.caption.setText(`${firstVisit ? "✓" : "↻"} ${view.spec.label}`);

    const visited = this.interactables.filter((item) => item.visited).length;
    const payload: InteractablePayload = {
      objectId: view.spec.id,
      objectType: view.spec.type,
      label: view.spec.label,
      missionId: null,
      progress: { visited, total: this.interactables.length },
    };

    gameBridge.emit(GAME_EVENTS.PLAYER_INTERACTED, payload);

    if (view.spec.type === "knowledge" || view.spec.type === "clue") {
      gameBridge.emit(GAME_EVENTS.REQUEST_OPEN_LEARNING_PANEL, payload);
    }
  }
}
