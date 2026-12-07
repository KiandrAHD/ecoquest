/**
 * Data-driven persistent world consequences for committed Story choices.
 *
 * Each choice option already sets a canonical flag (see dialogueDefinitions).
 * This single mapping derives the region's persisted `regionStates` value and
 * its in-world sign label from that flag, so committing a choice writes
 * `regionStates[regionId]` exactly once (executor is idempotent), and legacy
 * saves that only carry the flag resolve to the same variant.
 */
export interface StoryWorldEffect {
  regionId: string;
  /** Value persisted in `StoryModeState.regionStates[regionId]`. */
  state: string;
  /** Short in-world sign shown near the region's decision landmark. */
  label: string;
  /** Interactable/landmark id the sign is anchored to. */
  anchorId: string;
}

/** Committed-choice flag → persistent region world variant. */
export const STORY_WORLD_EFFECT_BY_FLAG: Readonly<Record<string, StoryWorldEffect>> = {
  "plan-authority": { regionId: "greenhaven-village", state: "official-report", label: "Laporan Resmi", anchorId: "rangga" },
  "plan-mobilize": { regionId: "greenhaven-village", state: "community-mobilized", label: "Gotong Royong Warga", anchorId: "rangga" },
  "plan-evidence": { regionId: "greenhaven-village", state: "evidence-team", label: "Tim Bukti Warga", anchorId: "rangga" },
  "river-monitoring": { regionId: "silverstream-river", state: "citizen-monitoring", label: "Pemantauan Warga", anchorId: "sari" },
  "river-filter": { regionId: "silverstream-river", state: "river-filter", label: "Penyaring Sumber", anchorId: "sari" },
  "emberfield-compost": { regionId: "emberfield-town", state: "compost-center", label: "Pusat Kompos", anchorId: "emberfield-sorting-bin" },
  "emberfield-incinerate": { regionId: "emberfield-town", state: "incineration", label: "Pembakaran Sampah", anchorId: "emberfield-sorting-bin" },
  "sunpeak-community": { regionId: "sunpeak-highlands", state: "community-solar", label: "Panel Surya Warga", anchorId: "sunpeak-panel-site" },
  "sunpeak-private": { regionId: "sunpeak-highlands", state: "private-solar", label: "Panel Surya Perusahaan", anchorId: "sunpeak-panel-site" },
  "sanctuary-cooperation": { regionId: "forgotten-sanctuary", state: "cooperation", label: "Visi Bersama", anchorId: "penjaga" },
  "sanctuary-single-hero": { regionId: "forgotten-sanctuary", state: "single-leader", label: "Satu Pemimpin", anchorId: "penjaga" },
  // Woods has no dialogue choice; completing its quest restores the corridor.
  "woods-complete": { regionId: "whispering-woods", state: "corridor-restored", label: "Koridor Pulih", anchorId: "woods-sick-tree" },
};

/** Committed choice option → persistent region world variant (canonical source). */
export const STORY_WORLD_EFFECT_BY_OPTION: Readonly<Record<string, StoryWorldEffect>> = {
  "plan-authority": STORY_WORLD_EFFECT_BY_FLAG["plan-authority"],
  "plan-mobilize": STORY_WORLD_EFFECT_BY_FLAG["plan-mobilize"],
  "plan-evidence": STORY_WORLD_EFFECT_BY_FLAG["plan-evidence"],
  "river-monitoring": STORY_WORLD_EFFECT_BY_FLAG["river-monitoring"],
  "river-filter": STORY_WORLD_EFFECT_BY_FLAG["river-filter"],
  "emberfield-compost": STORY_WORLD_EFFECT_BY_FLAG["emberfield-compost"],
  "emberfield-incinerate": STORY_WORLD_EFFECT_BY_FLAG["emberfield-incinerate"],
  "sunpeak-community": STORY_WORLD_EFFECT_BY_FLAG["sunpeak-community"],
  "sunpeak-private": STORY_WORLD_EFFECT_BY_FLAG["sunpeak-private"],
  "sanctuary-cooperation": STORY_WORLD_EFFECT_BY_FLAG["sanctuary-cooperation"],
  "sanctuary-single-hero": STORY_WORLD_EFFECT_BY_FLAG["sanctuary-single-hero"],
};

/** Choice records are authoritative; flags are the legacy fallback. */
export function deriveRegionStatesFromChoices(
  choices: ReadonlyArray<{ optionId: string }>,
  existing: Readonly<Record<string, string>>,
): Record<string, string> {
  const next = { ...existing };
  for (const choice of choices) {
    const effect = STORY_WORLD_EFFECT_BY_OPTION[choice.optionId];
    if (effect) next[effect.regionId] = effect.state;
  }
  return next;
}

/** All flag-derived region states, for save migration of legacy saves. */
export function deriveRegionStatesFromFlags(
  flags: readonly string[],
  existing: Readonly<Record<string, string>>,
): Record<string, string> {
  const next = { ...existing };
  for (const flag of flags) {
    const effect = STORY_WORLD_EFFECT_BY_FLAG[flag];
    if (effect) next[effect.regionId] = effect.state;
  }
  return next;
}

/** Resolves the active world variant for a region (persisted state wins, flag fallback for legacy saves). */
export function resolveStoryWorldEffect(
  regionId: string,
  state: {
    regionStates: Readonly<Record<string, string>>;
    flags: readonly string[];
    choices?: ReadonlyArray<{ optionId: string }>;
  },
): StoryWorldEffect | null {
  const persisted = state.regionStates[regionId];
  // Persisted state is authoritative; the committed record then the flag are
  // fallbacks that keep pre-migration saves rendering their real variant.
  if (persisted) {
    const byState = Object.values(STORY_WORLD_EFFECT_BY_FLAG).find(
      (effect) => effect.regionId === regionId && effect.state === persisted,
    );
    if (byState) return byState;
  }
  for (let i = (state.choices?.length ?? 0) - 1; i >= 0; i -= 1) {
    const effect = STORY_WORLD_EFFECT_BY_OPTION[state.choices![i].optionId];
    if (effect?.regionId === regionId) return effect;
  }
  for (let i = state.flags.length - 1; i >= 0; i -= 1) {
    const effect = STORY_WORLD_EFFECT_BY_FLAG[state.flags[i]];
    if (effect?.regionId === regionId) return effect;
  }
  return null;
}
