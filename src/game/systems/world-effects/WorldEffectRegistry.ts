import type { WorldEffectDefinition, WorldState } from "@/domain/types";
import { validateWorldEffectPlacement } from "@/game/systems/world-effects/placementDefinitions";
import type { WorldEffectPlacement } from "@/game/systems/world-effects/worldEffectTypes";

/** Registry deterministik; ID sama tidak pernah terdaftar dua kali. */
export class WorldEffectRegistry {
  private readonly effects = new Map<string, WorldEffectPlacement>();

  register(effect: WorldEffectDefinition): boolean {
    if (this.effects.has(effect.id)) return false;
    this.effects.set(effect.id, validateWorldEffectPlacement(effect));
    return true;
  }

  registerMany(effects: readonly WorldEffectDefinition[]): string[] {
    return effects.slice().sort((a, b) => a.id.localeCompare(b.id)).flatMap((effect) => this.register(effect) ? [effect.id] : []);
  }

  hydrate(state: WorldState, definitions: ReadonlyMap<string, WorldEffectDefinition>): void {
    for (const id of [...state.appliedEffectIds].sort()) {
      const definition = definitions.get(id);
      if (definition) this.register(definition);
    }
  }

  get(id: string): WorldEffectPlacement | undefined { return this.effects.get(id); }
  values(): WorldEffectPlacement[] { return [...this.effects.values()]; }
  clear(): void { this.effects.clear(); }
}
