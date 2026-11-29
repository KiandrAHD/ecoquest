import { beforeEach, describe, expect, it } from "vitest";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";
import { createDefaultDomainState, normalizeGameSave } from "@/services/storage/gameSave";
import { useGameStore } from "@/stores/gameStore";
import { WorldEffectRegistry } from "@/game/systems/world-effects/WorldEffectRegistry";
import { WorldEffectRenderer } from "@/game/systems/world-effects/WorldEffectRenderer";
import { allNpcReactions, getNpcReactionsForDecision, getNpcReactionsForNpc } from "@/data/npcReactions";

const RIVER = MISSION_DEFINITIONS[0];
const DECISION = RIVER.decisions[0];

function completeRiverObjectives(): void {
  const state = useGameStore.getState();
  const mission = state.progression.missions[RIVER.id];
  const objectives = Object.fromEntries(RIVER.objectives.map((item) => [item.id, "completed" as const]));
  useGameStore.setState({
    progression: { missions: { ...state.progression.missions, [RIVER.id]: { ...mission, status: "in-progress", objectives } } },
  });
}

beforeEach(() => {
  const base = createDefaultDomainState();
  useGameStore.setState({ ...base, saveStatus: "idle", lastSavedAt: null, hydrated: true });
  localStorage.clear();
});

describe("world effect state", () => {
  it("migrates v1 save with empty world state", () => {
    const migrated = normalizeGameSave({ version: 1, state: { player: { ecoCoins: 7 } } });
    expect(migrated.worldState).toEqual({ appliedEffectIds: [], permanentEffectIds: [] });
  });

  it("registers decision effects once and retains permanent effects on replay", () => {
    completeRiverObjectives();
    expect(useGameStore.getState().applyDecision(DECISION.id)?.ok).toBe(true);
    expect(useGameStore.getState().worldState).toEqual({
      appliedEffectIds: ["fx-river-treatment"],
      permanentEffectIds: ["fx-river-treatment"],
    });

    useGameStore.getState().resetMission(RIVER.id);
    expect(useGameStore.getState().worldState.appliedEffectIds).toEqual(["fx-river-treatment"]);
    useGameStore.getState().resetProgress();
    expect(useGameStore.getState().worldState).toEqual({ appliedEffectIds: [], permanentEffectIds: [] });
  });
});

describe("world effect renderer foundation", () => {
  it("validates anchors, registers once, and hydrates idempotently", () => {
    const effect = DECISION.worldEffects?.[0];
    expect(effect).toBeDefined();
    const registry = new WorldEffectRegistry();
    expect(registry.register(effect!)).toBe(true);
    expect(registry.register(effect!)).toBe(false);
    expect(registry.get(effect!.id)?.collisionAnchor.id).toBe("river-treatment-site");

    const rendered: string[] = [];
    const renderer = new WorldEffectRenderer(
      { has: (id) => rendered.includes(id), render: (placement) => rendered.push(placement.id) },
      new Map([[effect!.id, effect!]]),
    );
    const state = { appliedEffectIds: [effect!.id], permanentEffectIds: [effect!.id] };
    renderer.hydrate(state);
    renderer.hydrate(state);
    expect(rendered).toEqual([effect!.id]);
  });

  it("rejects unknown collision anchor", () => {
    const registry = new WorldEffectRegistry();
    expect(() => registry.register({ id: "bad", kind: "structure", anchorId: "missing" })).toThrow(/Unknown world-effect/);
  });
});

describe("authored decision consequences", () => {
  it("gives every decision valid world effects and self-consistent NPC reactions", () => {
    const decisions = MISSION_DEFINITIONS.flatMap((mission) => mission.decisions);
    const registry = new WorldEffectRegistry();
    for (const decision of decisions) {
      expect(decision.worldEffects?.length ?? 0).toBeGreaterThan(0);
      expect(decision.npcReactions?.length ?? 0).toBeGreaterThan(0);
      for (const effect of decision.worldEffects ?? []) {
        // Anchor hilang akan melempar; footprint invalid juga.
        expect(() => registry.register(effect)).not.toThrow();
      }
      for (const reaction of decision.npcReactions ?? []) {
        expect(reaction.decisionId).toBe(decision.id);
        expect(reaction.npcId.length).toBeGreaterThan(0);
      }
    }
  });

  it("looks up reactions by decision and NPC", () => {
    const reactions = getNpcReactionsForDecision("river-waste-treatment");
    expect(reactions).toHaveLength(1);
    expect(reactions[0].npcId).toBe("bu-sari");
    expect(getNpcReactionsForNpc("bu-sari")).toHaveLength(3);
    expect(allNpcReactions()).toHaveLength(MISSION_DEFINITIONS.flatMap((m) => m.decisions).length);
  });
});
