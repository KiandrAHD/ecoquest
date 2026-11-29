import type { DecisionDefinition, MissionDefinition, MissionObjective, ProgressionState } from "@/domain/types";

const defineDecisions = (decisions: DecisionDefinition[], requiredObjectives: string[]): DecisionDefinition[] =>
  decisions.map((decision) => ({ ...decision, requiredObjectives }));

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

const RIVER_DECISIONS: DecisionDefinition[] = defineDecisions([
  {
    id: "river-waste-treatment",
    title: "Bangun pengolahan limbah rumah tangga",
    cost: 30,
    effects: { environment: 14, economy: -4, resourceEfficiency: 8 },
    explanation:
      "Pengolahan limbah menurunkan pencemaran di sumbernya, tetapi memerlukan biaya pembangunan sehingga ekonomi sedikit berkurang.",
    // Fasilitas permanen: tetap ada meski misi di-replay.
    worldEffects: [
      { id: "fx-river-treatment", kind: "structure" as const, anchorId: "river-treatment-site", assetKey: "treatment-plant", permanent: true },
    ],
    npcReactions: [
      { id: "react-river-treatment", npcId: "bu-sari", decisionId: "river-waste-treatment", text: "Akhirnya limbah diolah di sumbernya, sungai kami bisa pulih.", mood: "positive" as const },
    ],
  },
  {
    id: "river-community-drive",
    title: "Gerakan bersih sungai bersama warga",
    cost: 15,
    effects: { community: 12, environment: 4 },
    explanation:
      "Aksi warga memperkuat kebersamaan dan langsung mengurangi sampah di sungai.",
    worldEffects: [
      { id: "fx-river-cleanup", kind: "cleanup" as const, anchorId: "river-cleanup-site", assetKey: "cleanup-crew" },
    ],
    npcReactions: [
      { id: "react-river-cleanup", npcId: "bu-sari", decisionId: "river-community-drive", text: "Warga bergotong royong membersihkan sungai hari ini.", mood: "positive" as const },
    ],
  },
  {
    id: "river-sorting-program",
    title: "Program pemilahan sampah desa",
    cost: 20,
    effects: { resourceEfficiency: 10, environment: 6, community: 4 },
    explanation:
      "Pemilahan dari sumber meningkatkan efisiensi sumber daya dan membantu menjaga air tetap bersih.",
    worldEffects: [
      { id: "fx-river-sorting", kind: "signage" as const, anchorId: "river-sorting-site", assetKey: "sorting-sign" },
    ],
    npcReactions: [
      { id: "react-river-sorting", npcId: "bu-sari", decisionId: "river-sorting-program", text: "Sekarang kami memilah sampah sebelum dibuang.", mood: "positive" as const },
    ],
  },
], RIVER_REQUIRED);

const MARKET_OBJECTIVES: MissionObjective[] = [
  { id: "market-sorting", title: "Amati tempat pemilahan sampah", required: true, learningId: "market-sorting" },
  { id: "market-organic", title: "Pelajari sampah organik pasar", required: true, learningId: "market-organic" },
  { id: "market-vendor", title: "Bicara dengan pedagang", required: true },
];

const MARKET_REQUIRED = ["market-sorting", "market-organic", "market-vendor"];

const MARKET_DECISIONS: DecisionDefinition[] = defineDecisions([
  {
    id: "market-compost",
    title: "Bangun pusat kompos pasar",
    cost: 25,
    effects: { environment: 12, resourceEfficiency: 8, economy: 3 },
    explanation:
      "Kompos mengubah sampah organik menjadi sumber daya, mengurangi beban lingkungan sekaligus menambah nilai ekonomi.",
    worldEffects: [
      { id: "fx-market-compost", kind: "structure" as const, anchorId: "market-compost-site", assetKey: "compost-hub", permanent: true },
    ],
    npcReactions: [
      { id: "react-market-compost", npcId: "pak-tani", decisionId: "market-compost", text: "Sampah organik pasar kini jadi kompos untuk kebun.", mood: "positive" as const },
    ],
  },
  {
    id: "market-reduce-packaging",
    title: "Kampanye kurangi kemasan sekali pakai",
    cost: 18,
    effects: { community: 8, environment: 6, resourceEfficiency: 5 },
    explanation: "Mengurangi kemasan dari sumber menurunkan volume sampah dan menggerakkan kebiasaan warga.",
    worldEffects: [
      { id: "fx-market-packaging", kind: "signage" as const, anchorId: "market-packaging-site", assetKey: "refill-sign" },
    ],
    npcReactions: [
      { id: "react-market-packaging", npcId: "pak-tani", decisionId: "market-reduce-packaging", text: "Pembeli mulai membawa wadah sendiri ke pasar.", mood: "positive" as const },
    ],
  },
], MARKET_REQUIRED);

const ENERGY_OBJECTIVES: MissionObjective[] = [
  { id: "energy-grid", title: "Periksa jaringan listrik", required: true, learningId: "energy-grid" },
  { id: "energy-solar", title: "Pelajari panel energi terbarukan", required: true, learningId: "energy-solar" },
  { id: "energy-household", title: "Bicara dengan warga tentang hemat energi", required: true },
];

const ENERGY_REQUIRED = ["energy-grid", "energy-solar", "energy-household"];

const ENERGY_DECISIONS: DecisionDefinition[] = defineDecisions([
  {
    id: "energy-solar-farm",
    title: "Bangun ladang surya komunitas",
    cost: 35,
    effects: { environment: 14, resourceEfficiency: 12, economy: -5 },
    explanation:
      "Energi terbarukan mengurangi emisi dan menaikkan efisiensi, dengan investasi awal yang membebani ekonomi.",
    worldEffects: [
      { id: "fx-energy-solar", kind: "structure" as const, anchorId: "energy-solar-site", assetKey: "solar-farm", permanent: true },
    ],
    npcReactions: [
      { id: "react-energy-solar", npcId: "petugas-energi", decisionId: "energy-solar-farm", text: "Panel surya sudah terpasang, energi bersih masuk ke jaringan.", mood: "positive" as const },
    ],
  },
  {
    id: "energy-efficiency-audit",
    title: "Audit efisiensi energi bangunan",
    cost: 20,
    effects: { resourceEfficiency: 10, economy: 6 },
    explanation: "Audit menemukan pemborosan sehingga energi dan biaya lebih efisien.",
    worldEffects: [
      { id: "fx-energy-audit", kind: "signage" as const, anchorId: "energy-audit-site", assetKey: "audit-badge" },
    ],
    npcReactions: [
      { id: "react-energy-audit", npcId: "petugas-energi", decisionId: "energy-efficiency-audit", text: "Audit selesai, bangunan sudah lebih hemat energi.", mood: "positive" as const },
    ],
  },
], ENERGY_REQUIRED);

/** Extra, declarative completion gates from the GDD (learning, decision, reflection). */
const RIVER_COMPLETION = {
  learningIds: ["clue-drain", "clue-waste", "knowledge-eco"],
  decisionIds: RIVER_DECISIONS.map((decision) => decision.id),
  miniGame: true,
  reflection: true,
};

/** All missions, in progression order. `unlocks` encodes the GDD chain. */
export const MISSION_DEFINITIONS: MissionDefinition[] = [
  {
    id: "save-our-river",
    number: 1,
    objectives: RIVER_OBJECTIVES,
    decisions: RIVER_DECISIONS,
    completionRequirements: RIVER_COMPLETION,
    unlocks: "zero-waste-neighborhood",
  },
  {
    id: "zero-waste-neighborhood",
    number: 2,
    objectives: MARKET_OBJECTIVES,
    decisions: MARKET_DECISIONS,
    completionRequirements: {
      learningIds: ["market-sorting", "market-organic"],
      decisionIds: MARKET_DECISIONS.map((decision) => decision.id),
      miniGame: true,
      reflection: true,
    },
    unlocks: "power-the-future",
  },
  {
    id: "power-the-future",
    number: 3,
    objectives: ENERGY_OBJECTIVES,
    decisions: ENERGY_DECISIONS,
    completionRequirements: {
      learningIds: ["energy-grid", "energy-solar"],
      decisionIds: ENERGY_DECISIONS.map((decision) => decision.id),
      miniGame: true,
      reflection: true,
    },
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
