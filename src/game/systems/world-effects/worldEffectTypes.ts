import type { CollisionAnchor, WorldEffectDefinition, WorldState } from "@/domain/types";

export type WorldEffectPlacement = WorldEffectDefinition & {
  collisionAnchor: CollisionAnchor;
};

/** Kontrak renderer agar domain tidak bergantung pada Phaser. */
export interface WorldEffectRenderTarget {
  has(effectId: string): boolean;
  render(effect: WorldEffectPlacement): void;
}

export interface WorldEffectHydrator {
  hydrate(worldState: WorldState): void;
}
