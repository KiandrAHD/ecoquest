import type { WorldEffectDefinition, WorldState } from "@/domain/types";

/** World state kosong: dipakai untuk new game dan reset penuh. */
export function emptyWorldState(): WorldState {
  return { appliedEffectIds: [], permanentEffectIds: [] };
}

/**
 * Mendaftarkan konsekuensi dunia dari sebuah keputusan secara deterministik.
 *
 * ID yang sama tidak pernah tercatat dua kali, dan `permanentEffectIds` hanya
 * memuat efek yang ditandai `permanent`. Fungsi murni: input tidak diubah.
 */
export function registerWorldEffects(
  state: WorldState,
  effects: readonly WorldEffectDefinition[],
): WorldState {
  if (effects.length === 0) return state;
  const applied = new Set(state.appliedEffectIds);
  const permanent = new Set(state.permanentEffectIds);
  for (const effect of effects) {
    applied.add(effect.id);
    if (effect.permanent) permanent.add(effect.id);
  }
  return {
    appliedEffectIds: [...applied],
    // Hanya efek yang benar-benar diterapkan boleh dianggap permanen.
    permanentEffectIds: [...permanent].filter((id) => applied.has(id)),
  };
}

/**
 * Replay misi: hanya efek permanen (konsekuensi global) yang dipertahankan,
 * efek sementara dibersihkan agar misi bisa dimainkan ulang dari kondisi bersih.
 */
export function retainPermanentWorldEffects(state: WorldState): WorldState {
  if (state.permanentEffectIds.length === 0) return emptyWorldState();
  return {
    appliedEffectIds: [...state.permanentEffectIds],
    permanentEffectIds: [...state.permanentEffectIds],
  };
}
