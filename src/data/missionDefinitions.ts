import type { DecisionDefinition, MissionDefinition, MissionObjective, ProgressionState } from "@/domain/types";

/**
 * Static, testable mission data.
 *
 * Every objective id is stable and matches the world hotspot id emitted by
 * Phaser, so a discovery maps to progress without any fuzzy matching. Every
 * decision effect lives here as plain data: the simulation engine never invents
 * a delta, it only sums what the data declares.
 */

const RIVER_OBJECTIVES: MissionObjective[] = [
  { id: "clue-drain", title: "Periksa saluran air limbah", required: true, learningId: "clue-drain" },
  { id: "clue-waste", title: "Catat sampah di tepi sungai", required: true, learningId: "clue-waste" },
  { id: "knowledge-eco", title: "Baca papan pengetahuan ECO", required: true, learningId: "knowledge-eco" },
  { id: "npc-bu-sari", title: "Bicara dengan Bu Sari", required: true },
  { id: "community-cleanup", title: "Kunjungi posko aksi warga", required: true },
  { id: "eco-companion", title: "Dengarkan petunjuk ECO", required: false, learningId: "eco-companion" },
];

const RIVER_REQUIRED = ["clue-drain", "clue-waste", "knowledge-eco", "npc-bu-sari", "community-cleanup"];

const RIVER_DECISIONS: DecisionDefinition[] = [
  {
    id: "river-waste-treatment",
    title: "Bangun pengolahan limbah rumah tangga",
    cost: 30,
    effects: { environment: 14, economy: -4, resourceEfficiency: 8 },
    explanation:
      "Pengolahan limbah menurunkan pencemaran di sumbernya, tetapi memerlukan biaya pembangunan sehingga ekonomi sedikit berkurang.",
  },
  {
    id: "river-community-drive",
    title: "Gerakan bersih sungai bersama warga",
    cost: 15,
    effects: { community: 12, environment: 4 },
    explanation:
      "Aksi warga memperkuat kebersamaan dan langsung mengurangi sampah di sungai.",
  },
  {
    id: "river-sorting-program",
    title: "Program pemilahan sampah desa",
    cost: 20,
    effects: { resourceEfficiency: 10, environment: 6, community: 4 },
    explanation:
      "Pemilahan dari sumber meningkatkan efisiensi sumber daya dan membantu menjaga air tetap bersih.",
  },
].map((decision) => ({ ...decision, requiredObjectives: RIVER_REQUIRED }));

const MARKET_OBJECTIVES: MissionObjective[] = [
  { id: "market-sorting", title: "Amati tempat pemilahan sampah", required: true, learningId: "market-sorting" },
  { id: "market-organic", title: "Pelajari sampah organik pasar", required: true, learningId: "market-organic" },
  { id: "market-vendor", title: "Bicara dengan pedagang", required: true },
];

const MARKET_REQUIRED = ["market-sorting", "market-organic", "market-vendor"];

const MARKET_DECISIONS: DecisionDefinition[] = [
  {
    id: "market-compost",
    title: "Bangun pusat kompos pasar",
    cost: 25,
    effects: { environment: 12, resourceEfficiency: 8, economy: 3 },
    explanation:
      "Kompos mengubah sampah organik menjadi sumber daya, mengurangi beban lingkungan sekaligus menambah nilai ekonomi.",
  },
  {
    id: "market-reduce-packaging",
    title: "Kampanye kurangi kemasan sekali pakai",
    cost: 18,
    effects: { community: 8, environment: 6, resourceEfficiency: 5 },
    explanation: "Mengurangi kemasan dari sumber menurunkan volume sampah dan menggerakkan kebiasaan warga.",
  },
].map((decision) => ({ ...decision, requiredObjectives: MARKET_REQUIRED }));

const ENERGY_OBJECTIVES: MissionObjective[] = [
  { id: "energy-grid", title: "Periksa jaringan listrik", required: true, learningId: "energy-grid" },
  { id: "energy-solar", title: "Pelajari panel energi terbarukan", required: true, learningId: "energy-solar" },
  { id: "energy-household", title: "Bicara dengan warga tentang hemat energi", required: true },
];

const ENERGY_REQUIRED = ["energy-grid", "energy-solar", "energy-household"];

const ENERGY_DECISIONS: DecisionDefinition[] = [
  {
    id: "energy-solar-farm",
    title: "Bangun ladang surya komunitas",
    cost: 35,
    effects: { environment: 14, resourceEfficiency: 12, economy: -5 },
    explanation:
      "Energi terbarukan mengurangi emisi dan menaikkan efisiensi, dengan investasi awal yang membebani ekonomi.",
  },
  {
    id: "energy-efficiency-audit",
    title: "Audit efisiensi energi bangunan",
    cost: 20,
    effects: { resourceEfficiency: 10, economy: 6 },
    explanation: "Audit menemukan pemborosan sehingga energi dan biaya lebih efisien.",
  },
].map((decision) => ({ ...decision, requiredObjectives: ENERGY_REQUIRED }));

/** All missions, in progression order. `unlocks` encodes the GDD chain. */
export const MISSION_DEFINITIONS: MissionDefinition[] = [
  {
    id: "save-our-river",
    number: 1,
    objectives: RIVER_OBJECTIVES,
    decisions: RIVER_DECISIONS,
    unlocks: "zero-waste-neighborhood",
  },
  {
    id: "zero-waste-neighborhood",
    number: 2,
    objectives: MARKET_OBJECTIVES,
    decisions: MARKET_DECISIONS,
    unlocks: "power-the-future",
  },
  {
    id: "power-the-future",
    number: 3,
    objectives: ENERGY_OBJECTIVES,
    decisions: ENERGY_DECISIONS,
  },
];

/** The mission every new game starts with. */
export const FIRST_MISSION_ID = MISSION_DEFINITIONS[0].id;

/** Eco Coin reward granted once when a mission completes (AD-13). */
export const MISSION_COMPLETE_REWARD = 60;

/** The mission every new game starts with. */
export function getMissionDefinition(id: string): MissionDefinition | undefined {
  return MISSION_DEFINITIONS.find((mission) => mission.id === id);
}

/** Looks up a decision across every mission. */
export function getDecisionDefinition(decisionId: string): DecisionDefinition | undefined {
  for (const mission of MISSION_DEFINITIONS) {
    const found = mission.decisions.find((decision) => decision.id === decisionId);
    if (found) return found;
  }
  return undefined;
}

/** Maps a stable objective id to its mission. */
export function findMissionByObjective(objectiveId: string): MissionDefinition | undefined {
  return MISSION_DEFINITIONS.find((mission) => mission.objectives.some((o) => o.id === objectiveId));
}

/** Maps a decision id to the mission that owns it. */
export function findMissionByDecision(decisionId: string): MissionDefinition | undefined {
  return MISSION_DEFINITIONS.find((mission) => mission.decisions.some((d) => d.id === decisionId));
}

/** Collects every decision id defined in data. */
export function allDecisionIds(): string[] {
  return MISSION_DEFINITIONS.flatMap((mission) => mission.decisions.map((decision) => decision.id));
}

/** Required objective titles the player has not completed yet. */
export function missingPrerequisites(progression: ProgressionState, decision: DecisionDefinition): string[] {
  const required = decision.requiredObjectives ?? [];
  if (required.length === 0) return [];
  const mission = findMissionByDecision(decision.id);
  if (!mission) return required;
  const progress = progression.missions[mission.id];
  if (!progress) return required;
  return required
    .filter((objectiveId) => progress.objectives[objectiveId] !== "completed")
    .map((objectiveId) => mission.objectives.find((objective) => objective.id === objectiveId)?.title ?? objectiveId);
}

export function isDecisionAvailable(progression: ProgressionState, decision: DecisionDefinition): boolean {
  return missingPrerequisites(progression, decision).length === 0;
}
