import type { NpcReactionDefinition } from "@/domain/types";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";

/**
 * Reaksi NPC bersumber dari data keputusan (`DecisionDefinition.npcReactions`).
 * Tidak ada teks reaksi yang ditulis di luar data: runtime hanya membaca ini.
 */
export function allNpcReactions(): NpcReactionDefinition[] {
  return MISSION_DEFINITIONS.flatMap((mission) =>
    mission.decisions.flatMap((decision) => decision.npcReactions ?? []),
  );
}

/** Reaksi yang dipicu oleh satu keputusan, urut sesuai data. */
export function getNpcReactionsForDecision(decisionId: string): NpcReactionDefinition[] {
  return allNpcReactions().filter((reaction) => reaction.decisionId === decisionId);
}

/** Semua reaksi untuk satu NPC, di seluruh misi. */
export function getNpcReactionsForNpc(npcId: string): NpcReactionDefinition[] {
  return allNpcReactions().filter((reaction) => reaction.npcId === npcId);
}
