import type { GameEventMap } from "@/game/bridge/events";

/**
 * Minimal, fully typed, bidirectional event bridge between React and Phaser.
 *
 * It wraps a plain `EventTarget` so it works identically in the browser and in
 * jsdom. Both directions of communication use the same instance:
 *   - Phaser emits domain events, React subscribes.
 *   - React emits commands, Phaser subscribes.
 *
 * `on()` always returns an unsubscribe function so callers can clean up in a
 * React effect or a Phaser scene shutdown handler and avoid leaked listeners.
 */
export class TypedEventBridge<Events extends object> {
  private readonly target: EventTarget;

  constructor() {
    this.target = new EventTarget();
  }

  emit<K extends keyof Events & string>(type: K, payload: Events[K]): void {
    this.target.dispatchEvent(new CustomEvent(type, { detail: payload }));
  }

  on<K extends keyof Events & string>(
    type: K,
    handler: (payload: Events[K]) => void,
  ): () => void {
    const listener = (event: Event): void => {
      handler((event as CustomEvent<Events[K]>).detail);
    };
    this.target.addEventListener(type, listener);
    return () => {
      this.target.removeEventListener(type, listener);
    };
  }
}

/** Single shared bridge instance for the application. */
export const gameBridge = new TypedEventBridge<GameEventMap>();
