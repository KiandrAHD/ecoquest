import type {
  GameDomainState,
  MissionDefinition,
  MissionObjective,
  MissionProgress,
  ObjectiveLifecycle,
} from "@/domain/types";
import type { MissionId } from "@/types";

/** Tahapan state machine panduan misi (sesuai GDD). */
export type MissionFlowStageId =
  | "briefing"
  | "investigation"
  | "learning"
  | "decision"
  | "world-consequence"
  | "reflection"
  | "completion"
  | "next-mission-introduction";

export type MissionFlowStatus = "active" | "completed" | "blocked";

export interface MissionFlowStage {
  id: MissionFlowStageId;
  status: MissionFlowStatus;
  title: string;
  description: string;
  instructions: string;
  /** Requirement yang belum selesai pada tahap ini (ramah pemain). */
  missingRequirements: string[];
  /** Objective yang harus dituju pada tahap ini, bila ada. */
  relevantObjectiveId?: string;
  /** Hotspot tujuan (id stabil = id objective). */
  destinationHotspotId?: string;
  /** Label tujuan dunia yang ditampilkan ke pemain. */
  destinationLabel?: string;
  /** Progres tahap bila bisa dihitung (mis. jumlah objective). */
  progress?: { done: number; total: number };
  nextStage: MissionFlowStageId | null;
}

export interface MissionFlowState {
  missionId: MissionId;
  active: MissionFlowStage;
  stages: MissionFlowStage[];
}

/** Semua data authoritative yang dipakai resolver. */
export type MissionFlowInput = Pick<
  GameDomainState,
  "progression" | "learning" | "miniGames" | "briefingsSeen" | "reflections" | "worldState"
>;

const OBJECTIVE_RANK: Record<ObjectiveLifecycle, number> = {
  "in-progress": 0,
  available: 1,
  "not-started": 2,
  completed: 3,
};

/** Objective berikutnya yang belum selesai, memprioritaskan yang sedang berjalan. */
function selectObjective(definition: MissionDefinition, progress: MissionProgress): MissionObjective | null {
  return (
    definition.objectives
      .filter((objective) => progress.objectives[objective.id] !== "completed")
      .sort((a, b) => OBJECTIVE_RANK[progress.objectives[a.id]] - OBJECTIVE_RANK[progress.objectives[b.id]])[0] ??
    null
  );
}

function requiredObjectives(definition: MissionDefinition): MissionObjective[] {
  return definition.objectives.filter((objective) => objective.required);
}

function objectivesDone(definition: MissionDefinition, progress: MissionProgress): boolean {
  return requiredObjectives(definition).every((objective) => progress.objectives[objective.id] === "completed");
}

function learningDone(definition: MissionDefinition, input: MissionFlowInput): boolean {
  return (definition.completionRequirements?.learningIds ?? []).every((id) => input.learning.completedIds.includes(id));
}

function miniGameDone(definition: MissionDefinition, input: MissionFlowInput): boolean {
  return definition.completionRequirements?.miniGame !== true || input.miniGames[definition.id]?.passed === true;
}

function decisionDone(definition: MissionDefinition, progress: MissionProgress): boolean {
  const required = definition.completionRequirements?.decisionIds ?? [];
  return required.length === 0 || required.some((id) => progress.appliedDecisionIds.includes(id));
}

/**
 * Konsekuensi dunia dianggap tampil bila efek dari keputusan yang diterapkan
 * sudah terdaftar di worldState. Renderer hanya menampilkan yang tercatat di
 * sini, jadi kondisi ini jujur terhadap dunia.
 */
function consequenceDone(definition: MissionDefinition, progress: MissionProgress, input: MissionFlowInput): boolean {
  const required = definition.completionRequirements?.decisionIds ?? [];
  if (required.length === 0) return true;
  const applied = definition.decisions.filter((decision) => progress.appliedDecisionIds.includes(decision.id));
  if (applied.length === 0) return false;
  return applied.some((decision) => {
    const effects = decision.worldEffects ?? [];
    return effects.every((effect) => input.worldState.appliedEffectIds.includes(effect.id));
  });
}

function reflectionDone(definition: MissionDefinition, input: MissionFlowInput): boolean {
  const requiresReflection = definition.completionRequirements?.reflection !== false;
  const wrote = input.reflections.some((entry) => entry.missionId === definition.id);
  return miniGameDone(definition, input) && (!requiresReflection || wrote);
}

/** Satu tahap sebelum status akhir dihitung. */
interface StageSeed {
  id: MissionFlowStageId;
  done: boolean;
  title: string;
  description: string;
  instructions: string;
  missingRequirements: string[];
  relevantObjectiveId?: string;
  destinationLabel?: string;
  progress?: { done: number; total: number };
  nextStage: MissionFlowStageId | null;
}

function seedStage(seed: StageSeed): StageSeed {
  return seed;
}

/**
 * Resolver murni: menentukan tahap aktif, menyelesaikan tahap, dan menyusun
 * instruksi berikutnya dari state domain. Tidak menyentuh store, UI, atau Phaser.
 */
export function getMissionFlow(definition: MissionDefinition, input: MissionFlowInput): MissionFlowState {
  const progress = input.progression.missions[definition.id];
  const guidance = definition.guidance;
  if (!progress || !guidance) {
    const blocked: MissionFlowStage = {
      id: "briefing",
      status: "blocked",
      title: "Misi belum tersedia",
      description: "Misi belum dapat dimainkan.",
      instructions: "Selesaikan misi sebelumnya terlebih dahulu.",
      missingRequirements: ["Misi belum terbuka."],
      nextStage: null,
    };
    return { missionId: definition.id, active: blocked, stages: [blocked] };
  }

  const briefingSeen = input.briefingsSeen.includes(definition.id);
  const objective = selectObjective(definition, progress);
  const required = requiredObjectives(definition);
  const doneCount = required.filter((item) => progress.objectives[item.id] === "completed").length;
  const investigationsDone = objectivesDone(definition, progress);
  const learningComplete = learningDone(definition, input);
  const miniGameComplete = miniGameDone(definition, input);
  const decisionComplete = decisionDone(definition, progress);
  const consequenceComplete = consequenceDone(definition, progress, input);
  const reflectionComplete = reflectionDone(definition, input);
  const completed = progress.status === "completed";

  const seeds: StageSeed[] = [
    seedStage({
      id: "briefing",
      done: briefingSeen,
      title: `Briefing Misi 0${definition.number}`,
      description: guidance.briefing.background,
      instructions: "Baca briefing dari ECO, lalu mulai petualangan.",
      missingRequirements: briefingSeen ? [] : ["Briefing belum ditutup."],
      nextStage: "investigation",
    }),
    seedStage({
      id: "investigation",
      done: investigationsDone,
      title: objective?.title ?? "Investigasi selesai",
      description: objective?.guidance?.why ?? "Kumpulkan bukti dari dunia misi.",
      instructions: objective?.guidance?.hint ?? guidance.decision.instructions,
      missingRequirements: investigationsDone ? [] : [`Selesaikan ${required.length - doneCount} tujuan investigasi.`],
      relevantObjectiveId: objective?.id,
      destinationLabel: objective?.guidance?.targetLabel ?? objective?.title,
      progress: { done: doneCount, total: required.length },
      nextStage: "learning",
    }),
    seedStage({
      id: "learning",
      // Mini-game adalah asesmen tahap belajar, jadi decision belum terbuka
      // sebelum materi dan asesmen sama-sama selesai.
      done: learningComplete && miniGameComplete,
      title: guidance.learning.title,
      description: guidance.learning.why ?? "Lengkapi pembelajaran misi.",
      instructions: guidance.learning.instructions,
      missingRequirements: [
        ...(!learningComplete ? ["Materi pembelajaran belum lengkap."] : []),
        ...(!miniGameComplete ? ["Mini-game pembelajaran belum lulus."] : []),
      ],
      nextStage: "decision",
    }),
    seedStage({
      id: "decision",
      done: decisionComplete,
      title: guidance.decision.title,
      description: guidance.decision.why ?? "Pilih solusi berdasarkan temuan.",
      instructions: guidance.decision.instructions,
      missingRequirements: decisionComplete ? [] : ["Belum ada keputusan misi yang diterapkan."],
      nextStage: "world-consequence",
    }),
    seedStage({
      id: "world-consequence",
      done: consequenceComplete,
      title: guidance.consequence.title,
      description: guidance.consequence.why ?? "Perhatikan dampak keputusan.",
      instructions: guidance.consequence.instructions,
      missingRequirements: consequenceComplete ? [] : ["Konsekuensi keputusan belum tampil di dunia."],
      nextStage: "reflection",
    }),
    seedStage({
      id: "reflection",
      done: reflectionComplete,
      title: guidance.reflection.title,
      description: guidance.reflection.why ?? "Tuliskan pembelajaranmu.",
      instructions: guidance.reflection.instructions,
      missingRequirements: [
        ...(!miniGameComplete ? ["Mini-game pembelajaran belum lulus."] : []),
        ...(definition.completionRequirements?.reflection === false || input.reflections.some((entry) => entry.missionId === definition.id)
          ? []
          : ["Refleksi misi belum ditulis."]),
      ],
      nextStage: "completion",
    }),
    seedStage({
      id: "completion",
      done: completed,
      title: guidance.completion.title,
      description: guidance.completion.why ?? "Semua requirement divalidasi otomatis.",
      instructions: guidance.completion.instructions,
      missingRequirements: completed ? [] : ["Menunggu validasi penyelesaian misi."],
      nextStage: definition.unlocks ? "next-mission-introduction" : null,
    }),
  ];

  // Status sekuensial: tahap hanya maju saat semua tahap sebelumnya selesai.
  let unlocked = true;
  const stages: MissionFlowStage[] = seeds.map((seed) => {
    let status: MissionFlowStatus;
    if (!unlocked) {
      status = "blocked";
    } else if (seed.done) {
      status = "completed";
    } else {
      status = "active";
      unlocked = false;
    }
    return {
      id: seed.id,
      status,
      title: seed.title,
      description: seed.description,
      instructions: seed.instructions,
      missingRequirements: status === "completed" ? [] : seed.missingRequirements,
      relevantObjectiveId: seed.relevantObjectiveId,
      destinationHotspotId: seed.relevantObjectiveId,
      destinationLabel: seed.destinationLabel,
      progress: seed.progress,
      nextStage: seed.nextStage,
    };
  });

  const active = stages.find((stage) => stage.status === "active") ?? stages[stages.length - 1];
  return { missionId: definition.id, active, stages };
}

/** Requirement tahap aktif yang belum selesai. */
export function getMissingFlowRequirements(definition: MissionDefinition, input: MissionFlowInput): string[] {
  return getMissionFlow(definition, input).active.missingRequirements;
}

/** Instruksi berikutnya yang harus ditampilkan; tidak pernah menunjuk objective selesai. */
export function getNextMissionInstruction(definition: MissionDefinition, input: MissionFlowInput): string {
  return getMissionFlow(definition, input).active.instructions;
}

/**
 * Instruksi "langkah berikutnya" setelah sebuah objective selesai.
 * Null bila belum ada objective yang selesai (fresh start).
 */
export function getObjectiveCompletionInstruction(
  definition: MissionDefinition,
  progress: MissionProgress,
): string | null {
  const lastCompleted = [...definition.objectives]
    .reverse()
    .find((objective) => progress.objectives[objective.id] === "completed");
  return lastCompleted?.guidance?.nextInstruction ?? null;
}