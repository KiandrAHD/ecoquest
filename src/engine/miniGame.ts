import type { MiniGameDefinition, MiniGameProgress } from "@/domain/types";
import { EMPTY_MINI_GAME } from "@/domain/types";

/** Player answers keyed by question id. */
export type MiniGameAnswers = Record<string, string>;

export interface MiniGameQuestionResult {
  questionId: string;
  correct: boolean;
  correctOptionId: string;
  explanation: string;
}

export interface MiniGameResult {
  correct: number;
  total: number;
  /** Score 0-100, rounded half up. */
  score: number;
  passed: boolean;
  perQuestion: MiniGameQuestionResult[];
}

/**
 * Menilai jawaban mini-game secara deterministik: urutan pertanyaan mengikuti
 * data, tidak ada randomness, dan pertanyaan yang tidak dijawab dihitung salah.
 * Fungsi murni, aman dipakai di test dan di store.
 */
export function evaluateMiniGame(definition: MiniGameDefinition, answers: MiniGameAnswers): MiniGameResult {
  const perQuestion: MiniGameQuestionResult[] = definition.questions.map((question) => ({
    questionId: question.id,
    correct: answers[question.id] === question.correctOptionId,
    correctOptionId: question.correctOptionId,
    explanation: question.explanation,
  }));

  const total = definition.questions.length;
  const correct = perQuestion.filter((entry) => entry.correct).length;
  const score = total === 0 ? 0 : Math.round((correct / total) * 100);

  return {
    correct,
    total,
    score,
    passed: total > 0 && score >= definition.passThreshold,
    perQuestion,
  };
}

/** Menggabungkan percobaan baru ke progres tersimpan tanpa regresi. */
export function mergeMiniGameProgress(
  previous: MiniGameProgress | undefined,
  result: MiniGameResult,
): MiniGameProgress {
  const base = previous ?? EMPTY_MINI_GAME;
  return {
    attempts: base.attempts + 1,
    bestScore: Math.max(base.bestScore, result.score),
    passed: base.passed || result.passed,
  };
}