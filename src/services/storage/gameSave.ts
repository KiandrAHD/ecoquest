import type {
  AssessmentProgress,
  CityIndicators,
  DecisionHistoryEntry,
  GameDomainState,
  LearningProgress,
  MissionCompletionRecord,
  MissionProgress,
  ProgressionState,
  ReflectionEntry,
} from "@/domain/types";
import { createEmptyAssessmentProgress } from "@/domain/types";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";
import { normalizeStoryModeState } from "@/services/storage/storyModeSave";
import type { MissionId } from "@/types";
import { clampEcoCoins, normalizeIndicators } from "@/domain/invariants";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";
import { PRE_TEST, POST_TEST } from "@/data/assessment";
import { evaluateAssessment } from "@/engine/assessment";
import { createInitialProgression, reconcileProgression } from "@/engine/mission";

/**
 * Versioned game save for the authoritative domain state.
 *
 * Key is fixed (`ecoquest.save.v1`) and never shared with settings
 * (`ecoquest.settings.v1`) or the transient journal (`ecoquest.progress.v1`).
 * Reads validate and coerce every field: a corrupt payload degrades to a fresh
 * default state instead of throwing. The shape is versioned so a future
 * migration can branch on `version`.
 */
export const GAME_SAVE_KEY = "ecoquest.save.v1";
export const GAME_SAVE_VERSION = 7;

/**
 * Migrasi v1 -> v2: `worldState` ditambahkan untuk konsekuensi lingkungan.
 * Migrasi v2 -> v3: `miniGames` ditambahkan untuk skor/passing assessment.
 * Migrasi v3 -> v4: `briefingsSeen` ditambahkan agar briefing tidak berulang.
 * Migrasi v4 -> v5: `assessments` ditambahkan untuk pre-test/post-test.
 * Migrasi v5 -> v6: kampanye tumbuh dari 3 misi/5 distrik menjadi 6 misi/6
 *   distrik, indikator kota menjadi 6 dimensi bernama, dan `story` ditambahkan.
 *   `power-the-future` tetap memakai id lama (sekarang misi 05) sehingga
 *   progres energi pemain lama tidak hilang. Save lama tetap valid:
 *   `normalizeGameSave` mengisi field baru dengan state aman, memetakan
 *   indikator lama ke indikator baru, dan memperbaiki rantai unlock.
 * Migrasi v6 -> v7: `storyMode` ditambahkan sebagai namespace progresi Story
 *   Mode yang terisolasi. Save lama tetap valid: field Mission Mode tidak
 *   disentuh, dan `normalizeStoryModeState` mengisi state Story Mode kosong.
 */

export interface StoredGameSave {
  version: number;
  savedAt: string;
  state: GameDomainState;
}

const MISSION_IDS: readonly MissionId[] = MISSION_DEFINITIONS.map((mission) => mission.id);

/** Default new-game domain state. */
export function createDefaultDomainState(): GameDomainState {
  const indicators: CityIndicators = {
    waterQuality: 42,
    wasteManagement: 38,
    environmentalAwareness: 45,
    biodiversity: 40,
    energyEfficiency: 36,
    circularEconomy: 30,
  };
  return {
    player: { ecoCoins: 150 },
    city: { indicators, appliedDecisionIds: [] },
    progression: createInitialProgression(),
    learning: { completedIds: [] },
    miniGames: {},
    assessments: createEmptyAssessmentProgress(),
    briefingsSeen: [],
    reflections: [],
    decisionHistory: [],
    missionCompletions: [],
    worldState: { appliedEffectIds: [], permanentEffectIds: [] },
    story: { flags: [], committedDecisionIds: [] },
    storyMode: createEmptyStoryModeState(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function pickStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item === "string" && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

/**
 * Migrates a legacy 4-key indicator object to the six named indicators.
 *
 * Legacy keys (v5): environment, community, economy, resourceEfficiency.
 * The mapping is explicit and lossless in spirit: each new indicator derives
 * from the legacy values it actually depended on, so an old save keeps a
 * sensible city condition instead of resetting to defaults.
 */
function migrateLegacyIndicators(raw: Record<string, unknown>, fallback: CityIndicators): CityIndicators {
  const legacyEnvironment = pickNumber(raw.environment, Number.NaN);
  const legacyCommunity = pickNumber(raw.community, Number.NaN);
  const legacyEconomy = pickNumber(raw.economy, Number.NaN);
  const legacyEfficiency = pickNumber(raw.resourceEfficiency, Number.NaN);
  const hasLegacy =
    Number.isFinite(legacyEnvironment) ||
    Number.isFinite(legacyCommunity) ||
    Number.isFinite(legacyEconomy) ||
    Number.isFinite(legacyEfficiency);
  if (!hasLegacy) return { ...fallback };

  const env = Number.isFinite(legacyEnvironment) ? legacyEnvironment : fallback.waterQuality;
  const community = Number.isFinite(legacyCommunity) ? legacyCommunity : fallback.environmentalAwareness;
  const economy = Number.isFinite(legacyEconomy) ? legacyEconomy : fallback.circularEconomy;
  const efficiency = Number.isFinite(legacyEfficiency) ? legacyEfficiency : fallback.energyEfficiency;

  return normalizeIndicators({
    // Water was the environmental core of the old model.
    waterQuality: env,
    // Waste handling tracked the old resource-efficiency behaviour.
    wasteManagement: Math.round((efficiency + env) / 2),
    environmentalAwareness: community,
    // Biodiversity was implicit in the old environment score.
    biodiversity: env,
    energyEfficiency: efficiency,
    circularEconomy: economy,
  });
}

function normalizeIndicatorsInput(raw: unknown, fallback: CityIndicators): CityIndicators {
  if (!isRecord(raw)) return { ...fallback };
  // Any object still carrying a legacy key goes through the explicit migration.
  const hasLegacyKey =
    "environment" in raw || "community" in raw || "economy" in raw || "resourceEfficiency" in raw;
  if (hasLegacyKey) return migrateLegacyIndicators(raw, fallback);
  return normalizeIndicators({
    waterQuality: pickNumber(raw.waterQuality, fallback.waterQuality),
    wasteManagement: pickNumber(raw.wasteManagement, fallback.wasteManagement),
    environmentalAwareness: pickNumber(raw.environmentalAwareness, fallback.environmentalAwareness),
    biodiversity: pickNumber(raw.biodiversity, fallback.biodiversity),
    energyEfficiency: pickNumber(raw.energyEfficiency, fallback.energyEfficiency),
    circularEconomy: pickNumber(raw.circularEconomy, fallback.circularEconomy),
  });
}

function normalizeLearning(raw: unknown): LearningProgress {
  if (!isRecord(raw)) return { completedIds: [] };
  return { completedIds: pickStringArray(raw.completedIds) };
}

function normalizeMiniGames(raw: unknown): GameDomainState["miniGames"] {
  if (!isRecord(raw)) return {};
  const result: GameDomainState["miniGames"] = {};
  for (const id of MISSION_IDS) {
    const entry = isRecord(raw[id]) ? raw[id] : null;
    if (!entry) continue;
    result[id] = {
      attempts: Math.max(0, Math.floor(pickNumber(entry.attempts, 0))),
      bestScore: Math.max(0, Math.min(100, pickNumber(entry.bestScore, 0))),
      passed: entry.passed === true,
    };
  }
  return result;
}

/** Normalisasi world state lama: field baru aman ditambahkan tanpa merusak save. */
function normalizeWorldState(raw: unknown): GameDomainState["worldState"] {
  if (!isRecord(raw)) return { appliedEffectIds: [], permanentEffectIds: [] };
  const applied = pickStringArray(raw.appliedEffectIds);
  const permanent = pickStringArray(raw.permanentEffectIds).filter((id) => applied.includes(id));
  return { appliedEffectIds: applied, permanentEffectIds: permanent };
}

/** Story flags and committed decisions are plain, de-duplicated id lists. */
function normalizeStory(raw: unknown): GameDomainState["story"] {
  if (!isRecord(raw)) return { flags: [], committedDecisionIds: [] };
  return {
    flags: pickStringArray(raw.flags),
    committedDecisionIds: pickStringArray(raw.committedDecisionIds),
  };
}

function normalizeAnswers(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) return {};
  const answers: Record<string, string> = {};
  for (const [questionId, value] of Object.entries(raw)) {
    if (typeof value === "string" && value.length > 0) answers[questionId] = value;
  }
  return answers;
}

/**
 * Recomputes stored assessment scores from the answer key. A tampered or stale
 * `score` in LocalStorage can never inflate the learning report.
 */
function normalizeAssessments(raw: unknown): AssessmentProgress {
  const result = createEmptyAssessmentProgress();
  if (!isRecord(raw)) return result;
  for (const phase of ["pre", "post"] as const) {
    const entry = raw[phase];
    if (!isRecord(entry)) continue;
    const answers = normalizeAnswers(entry.answers);
    if (Object.keys(answers).length === 0) continue;
    const definition = phase === "pre" ? PRE_TEST : POST_TEST;
    const evaluation = evaluateAssessment(definition, answers);
    result[phase] = {
      id: typeof entry.id === "string" ? entry.id : `assessment-${phase}`,
      phase,
      answers,
      correct: evaluation.correct,
      total: evaluation.total,
      score: evaluation.score,
      completedAt: typeof entry.completedAt === "string" ? entry.completedAt : new Date(0).toISOString(),
    };
  }
  return result;
}

function normalizeDecisionHistory(raw: unknown): DecisionHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry): DecisionHistoryEntry[] => {
    if (!isRecord(entry) || typeof entry.id !== "string" || typeof entry.decisionId !== "string" || typeof entry.title !== "string") return [];
    const before = normalizeIndicatorsInput(entry.before, createDefaultDomainState().city.indicators);
    const after = normalizeIndicatorsInput(entry.after, before);
    return [{
      id: entry.id,
      decisionId: entry.decisionId,
      title: entry.title,
      appliedAt: typeof entry.appliedAt === "string" ? entry.appliedAt : new Date().toISOString(),
      cost: Math.max(0, pickNumber(entry.cost, 0)),
      before,
      after,
      explanation: typeof entry.explanation === "string" ? entry.explanation : "",
      summary: typeof entry.summary === "string" ? entry.summary : "Keputusan diterapkan.",
    }];
  });
}

function normalizeReflections(raw: unknown): ReflectionEntry[] {
  if (!Array.isArray(raw)) return [];
  const result: ReflectionEntry[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!isRecord(entry) || typeof entry.id !== "string" || typeof entry.text !== "string" || seen.has(entry.id)) {
      continue;
    }
    seen.add(entry.id);
    result.push({
      id: entry.id,
      missionId: MISSION_IDS.includes(entry.missionId as MissionId) ? (entry.missionId as MissionId) : null,
      text: entry.text,
      createdAt: typeof entry.createdAt === "string" ? entry.createdAt : new Date().toISOString(),
    });
  }
  return result;
}

/**
 * Completion records are the exactly-once ledger for rewards and transitions.
 * A v1 save has no field; missions already `completed` are projected as records
 * with `rewardGranted: true` so a reload can never grant the reward twice.
 */
function normalizeMissionCompletions(
  raw: unknown,
  progression: ProgressionState,
  fallbackTimestamp: string,
): MissionCompletionRecord[] {
  const result: MissionCompletionRecord[] = [];
  const seen = new Set<MissionId>();
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (!isRecord(entry) || typeof entry.missionId !== "string") continue;
      const missionId = entry.missionId as MissionId;
      if (!MISSION_IDS.includes(missionId) || seen.has(missionId)) continue;
      seen.add(missionId);
      result.push({
        missionId,
        completedAt: typeof entry.completedAt === "string" ? entry.completedAt : fallbackTimestamp,
        rewardGranted: entry.rewardGranted !== false,
      });
    }
  }
  for (const missionId of MISSION_IDS) {
    if (progression.missions[missionId]?.status !== "completed" || seen.has(missionId)) continue;
    seen.add(missionId);
    result.push({ missionId, completedAt: fallbackTimestamp, rewardGranted: true });
  }
  return result;
}

function normalizeProgression(raw: unknown, fallback: ProgressionState): ProgressionState {
  if (!isRecord(raw) || !isRecord(raw.missions)) return fallback;
  const missions = {} as Record<MissionId, MissionProgress>;
  for (const definition of MISSION_DEFINITIONS) {
    const stored = isRecord(raw.missions[definition.id]) ? (raw.missions[definition.id] as Record<string, unknown>) : {};
    const fallbackProgress = fallback.missions[definition.id];
    const statusCandidate = stored.status;
    const status =
      statusCandidate === "locked" ||
      statusCandidate === "available" ||
      statusCandidate === "in-progress" ||
      statusCandidate === "completed"
        ? statusCandidate
        : fallbackProgress.status;
    const objectives: MissionProgress["objectives"] = {};
    for (const objective of definition.objectives) {
      const value = isRecord(stored.objectives) ? stored.objectives[objective.id] : undefined;
      const valid =
        value === "not-started" || value === "available" || value === "in-progress" || value === "completed";
      objectives[objective.id] = valid
        ? (value as MissionProgress["objectives"][string])
        : fallbackProgress.objectives[objective.id];
    }
    missions[definition.id] = {
      missionId: definition.id,
      status,
      objectives,
      appliedDecisionIds: pickStringArray(stored.appliedDecisionIds),
    };
  }
  return { missions };
}

/** Coerces arbitrary parsed data into a complete, valid domain state. */
export function normalizeGameSave(raw: unknown): GameDomainState {
  const fallback = createDefaultDomainState();
  const source = isRecord(raw) && isRecord(raw.state) ? raw.state : isRecord(raw) ? raw : {};

  const player = isRecord(source.player) ? source.player : {};
  const city = isRecord(source.city) ? source.city : {};
  // Old saves can contain a completed mission while its next mission remained
  // locked due to an earlier UI-only progression path. Reconcile from the
  // completion chain without touching coins, indicators, history, or effects.
  const progression = reconcileProgression(normalizeProgression(source.progression, fallback.progression));
  const completionTimestamp = isRecord(raw) && typeof raw.savedAt === "string" ? raw.savedAt : new Date(0).toISOString();

  return {
    player: { ecoCoins: clampEcoCoins(pickNumber(player.ecoCoins, fallback.player.ecoCoins)) },
    city: {
      indicators: normalizeIndicatorsInput(city.indicators, fallback.city.indicators),
      appliedDecisionIds: pickStringArray(city.appliedDecisionIds),
    },
    progression,
    learning: normalizeLearning(source.learning),
    miniGames: normalizeMiniGames(source.miniGames),
    assessments: normalizeAssessments(source.assessments),
    briefingsSeen: pickStringArray(source.briefingsSeen).filter((id) => MISSION_IDS.includes(id as MissionId)) as MissionId[],
    reflections: normalizeReflections(source.reflections),
    decisionHistory: normalizeDecisionHistory(source.decisionHistory),
    missionCompletions: normalizeMissionCompletions(source.missionCompletions, progression, completionTimestamp),
    worldState: normalizeWorldState(source.worldState),
    story: normalizeStory(source.story),
    storyMode: normalizeStoryModeState(source.storyMode),
  };
}

function safeStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Reads the save. Returns null when absent, unreadable, or on a future version. */
export function loadGameSave(): { state: GameDomainState; savedAt: string | null } | null {
  const storage = safeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(GAME_SAVE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isRecord(parsed) && typeof parsed.version === "number" && parsed.version > GAME_SAVE_VERSION) {
      // A newer build wrote this save; do not guess its shape.
      return null;
    }
    return {
      state: normalizeGameSave(parsed),
      savedAt: isRecord(parsed) && typeof parsed.savedAt === "string" ? parsed.savedAt : null,
    };
  } catch {
    return null;
  }
}

/** Persists domain state. Returns whether the write succeeded. */
export function saveGameSave(state: GameDomainState): boolean {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    const payload: StoredGameSave = {
      version: GAME_SAVE_VERSION,
      savedAt: new Date().toISOString(),
      state,
    };
    storage.setItem(GAME_SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/** Removes the save entirely (reset progress). */
export function clearGameSave(): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(GAME_SAVE_KEY);
  } catch {
    /* ignore storage failures */
  }
}

export function hasGameSave(): boolean {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    return storage.getItem(GAME_SAVE_KEY) !== null;
  } catch {
    return false;
  }
}
