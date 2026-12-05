import type { CollisionAnchor, WorldEffectDefinition } from "@/domain/types";
import type { WorldEffectPlacement } from "@/game/systems/world-effects/worldEffectTypes";

/** Anchor deklaratif menyediakan titik interaksi dan footprint collision eksplisit. */
export const COLLISION_ANCHORS: Record<string, CollisionAnchor> = {
  "river-treatment-site": { id: "river-treatment-site", x: 13.4, y: 12, width: 2, height: 2 },
  "river-cleanup-site": { id: "river-cleanup-site", x: 22.4, y: 18.8, width: 2, height: 2 },
  "river-sorting-site": { id: "river-sorting-site", x: 15.8, y: 17.8, width: 1, height: 1 },
  "market-compost-site": { id: "market-compost-site", x: 12, y: 12, width: 2, height: 2 },
  "market-packaging-site": { id: "market-packaging-site", x: 15, y: 15, width: 1, height: 1 },
  "energy-solar-site": { id: "energy-solar-site", x: 20, y: 12, width: 3, height: 2 },
  "energy-audit-site": { id: "energy-audit-site", x: 20, y: 12, width: 1, height: 1 },
  "edu-curriculum-site": { id: "edu-curriculum-site", x: 14, y: 14, width: 2, height: 2 },
  "edu-monitoring-site": { id: "edu-monitoring-site", x: 20, y: 12, width: 1, height: 1 },
  "green-forest-site": { id: "green-forest-site", x: 12, y: 16, width: 3, height: 2 },
  "green-garden-site": { id: "green-garden-site", x: 22, y: 15, width: 2, height: 2 },
  "waste-circular-site": { id: "waste-circular-site", x: 14, y: 16, width: 2, height: 2 },
  "waste-symbiosis-site": { id: "waste-symbiosis-site", x: 20, y: 18, width: 1, height: 1 },
};

/** Memastikan definisi efek tidak merujuk anchor hilang atau footprint invalid. */
export function validateWorldEffectPlacement(effect: WorldEffectDefinition): WorldEffectPlacement {
  const anchor = COLLISION_ANCHORS[effect.anchorId];
  if (!anchor) throw new Error(`Unknown world-effect collision anchor: ${effect.anchorId}`);
  if (![anchor.x, anchor.y, anchor.width, anchor.height].every(Number.isFinite) || anchor.width <= 0 || anchor.height <= 0) {
    throw new Error(`Invalid world-effect collision anchor: ${effect.anchorId}`);
  }
  if (effect.collisionAnchor && effect.collisionAnchor.id !== anchor.id) {
    throw new Error(`World-effect collision anchor mismatch: ${effect.id}`);
  }
  return { ...effect, collisionAnchor: { ...anchor } };
}
