import type { WorldEffectDefinition, WorldState } from "@/domain/types";
import { validateWorldEffectPlacement } from "@/game/systems/world-effects/placementDefinitions";
import type { WorldEffectHydrator, WorldEffectPlacement, WorldEffectRenderTarget } from "@/game/systems/world-effects/worldEffectTypes";

/**
 * Placeholder renderer — abstract & idempotent hydration, tanpa Phaser.
 *
 * Renderer nyata (Phaser) cukup mengimplementasikan WorldEffectRenderTarget.
 * Memanggil hydrate() berkali-kali dengan state yang sama tidak menggandakan
 * efek; efek yang sudah ada dilewati (idempotent).
 */
export class WorldEffectRenderer implements WorldEffectHydrator {
  private readonly target: WorldEffectRenderTarget;
  private readonly definitions: ReadonlyMap<string, WorldEffectDefinition>;

  constructor(target: WorldEffectRenderTarget, definitions: ReadonlyMap<string, WorldEffectDefinition>) {
    this.target = target;
    this.definitions = definitions;
  }

  hydrate(worldState: WorldState): void {
    for (const id of orderedEffectIds(worldState)) {
      if (this.target.has(id)) continue;
      const definition = this.definitions.get(id);
      if (!definition) continue;
      this.target.render(validateWorldEffectPlacement(definition));
    }
  }
}

/** Urutan deterministik: permanen lebih dulu, lalu alfabetis. */
export function orderedEffectIds(worldState: WorldState): string[] {
  const permanent = new Set(worldState.permanentEffectIds);
  return [...worldState.appliedEffectIds].slice().sort((a, b) => {
    const pa = permanent.has(a) ? 0 : 1;
    const pb = permanent.has(b) ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return a.localeCompare(b);
  });
}

/** Helper untuk renderer yang perlu menormalkan efek tunggal. */
export function toPlacement(definition: WorldEffectDefinition): WorldEffectPlacement {
  return validateWorldEffectPlacement(definition);
}
