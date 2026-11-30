import type { AssessmentAttempt } from "@/domain/types";

/**
 * Deterministic assessment engine (Phase 5).
 *
 * Scores are always derived from actual answers: unanswered questions count as
 * incorrect, there is no randomness, and the same inputs always produce the same
 * output. Nothing here invents a score or a learning gain.
 */

export type AssessmentPhase = "pre" | "post";
export type AssessmentTheme = "air" | "sampah" | "energi" | "sdg";

export interface AssessmentOption {
  id: string;
  label: string;
}

export interface AssessmentSource {
  label: string;
  url: string;
}

export interface AssessmentQuestion {
  /** Stable question id; never reused for different content. */
  id: string;
  theme: AssessmentTheme;
  prompt: string;
  options: AssessmentOption[];
  correctOptionId: string;
  /** Why the chosen answer is correct. */
  correctFeedback: string;
  /** Why the chosen answer is wrong (shown when incorrect). */
  incorrectFeedback: string;
  /** Concept explanation, shown regardless of correctness. */
  explanation: string;
  /** Related learning module, when authored. */
  learningId?: string;
  /** Learning outcomes (EDUCATION_FRAMEWORK §4) measured by this item. */
  outcomeIds: string[];
  /** Traceable source for the concept. */
  source?: AssessmentSource;
}

export interface AssessmentDefinition {
  phase: AssessmentPhase;
  title: string;
  instructions: string;
  questions: AssessmentQuestion[];
}

/** Map of question id -> selected option id. */
export type AssessmentAnswers = Record<string, string>;

export interface AssessmentQuestionResult {
  questionId: string;
  theme: AssessmentTheme;
  prompt: string;
  selectedOptionId: string | null;
  correctOptionId: string;
  correct: boolean;
  /** "Benar", "Salah", or "Belum dijawab". */
  status: "correct" | "incorrect" | "unanswered";
  feedback: string;
  explanation: string;
  learningId?: string;
  outcomeIds: string[];
  source?: AssessmentSource;
}

export type AssessmentCategory = "Sangat baik" | "Baik" | "Cukup" | "Perlu belajar lagi";

export interface AssessmentResult {
  phase: AssessmentPhase;
  correct: number;
  total: number;
  /** 0-100, rounded half up. Derived from correct/total only. */
  score: number;
  category: AssessmentCategory;
  answeredCount: number;
  unansweredCount: number;
  perQuestion: AssessmentQuestionResult[];
}

export const ASSESSMENT_CATEGORY_THRESHOLDS = {
  veryGood: 85,
  good: 70,
  enough: 50,
} as const;

/** Transparent, threshold-based category. Not an official grade. */
export function categorizeScore(score: number): AssessmentCategory {
  if (score >= ASSESSMENT_CATEGORY_THRESHOLDS.veryGood) return "Sangat baik";
  if (score >= ASSESSMENT_CATEGORY_THRESHOLDS.good) return "Baik";
  if (score >= ASSESSMENT_CATEGORY_THRESHOLDS.enough) return "Cukup";
  return "Perlu belajar lagi";
}

/**
 * Grades every question. Questions without an answer are incorrect and marked
 * `unanswered` so the report can be honest about what was skipped.
 */
export function evaluateAssessment(
  definition: AssessmentDefinition,
  answers: AssessmentAnswers,
): AssessmentResult {
  const perQuestion: AssessmentQuestionResult[] = definition.questions.map((question) => {
    const selected = answers[question.id] ?? null;
    const correct = selected !== null && selected === question.correctOptionId;
    const status = selected === null ? "unanswered" : correct ? "correct" : "incorrect";
    return {
      questionId: question.id,
      theme: question.theme,
      prompt: question.prompt,
      selectedOptionId: selected,
      correctOptionId: question.correctOptionId,
      correct,
      status,
      feedback: correct ? question.correctFeedback : question.incorrectFeedback,
      explanation: question.explanation,
      learningId: question.learningId,
      outcomeIds: question.outcomeIds,
      source: question.source,
    };
  });

  const total = perQuestion.length;
  const correct = perQuestion.filter((entry) => entry.correct).length;
  const answeredCount = perQuestion.filter((entry) => entry.selectedOptionId !== null).length;
  const score = total === 0 ? 0 : Math.round((correct / total) * 100);

  return {
    phase: definition.phase,
    correct,
    total,
    score,
    category: categorizeScore(score),
    answeredCount,
    unansweredCount: total - answeredCount,
    perQuestion,
  };
}

/** Persists an attempt; the stored score is recomputed, never trusted blindly. */
export function createAssessmentAttempt(
  definition: AssessmentDefinition,
  answers: AssessmentAnswers,
  now: () => Date = () => new Date(),
): AssessmentAttempt {
  const result = evaluateAssessment(definition, answers);
  const trimmed: AssessmentAnswers = {};
  for (const question of definition.questions) {
    const value = answers[question.id];
    if (typeof value === "string" && value.length > 0) trimmed[question.id] = value;
  }
  return {
    id: `assessment-${definition.phase}-${now().getTime()}`,
    phase: definition.phase,
    answers: trimmed,
    correct: result.correct,
    total: result.total,
    score: result.score,
    completedAt: now().toISOString(),
  };
}

export interface AssessmentComparison {
  preScore: number | null;
  postScore: number | null;
  /** Post − pre in percentage points. null unless both attempts exist. */
  gain: number | null;
  direction: "improved" | "unchanged" | "declined" | "incomplete";
  byTheme: Array<{
    theme: AssessmentTheme;
    label: string;
    preCorrect: number;
    postCorrect: number;
    total: number;
  }>;
  /** Learning outcomes with the number of correct items in each attempt. */
  byOutcome: Array<{
    outcomeId: string;
    preCorrect: number;
    postCorrect: number;
    total: number;
  }>;
}

const THEME_LABELS: Record<AssessmentTheme, string> = {
  air: "Air bersih",
  sampah: "Sampah & konsumsi",
  energi: "Energi",
  sdg: "Pemetaan SDGs",
};

function countCorrect(
  questions: AssessmentQuestion[],
  answers: AssessmentAnswers | undefined,
): number {
  if (!answers) return 0;
  return questions.filter((question) => answers[question.id] === question.correctOptionId).length;
}

/**
 * Compares two persisted attempts. `gain` is a percentage-point difference, not
 * causal proof that the game alone produced the change. Definitions are passed in
 * so per-theme and per-outcome breakdowns come from the actual answer keys.
 */
export function compareAssessments(
  pre: AssessmentAttempt | null,
  post: AssessmentAttempt | null,
  preDefinition: AssessmentDefinition,
  postDefinition: AssessmentDefinition,
): AssessmentComparison {
  const preScore = pre?.score ?? null;
  const postScore = post?.score ?? null;
  const gain = preScore !== null && postScore !== null ? postScore - preScore : null;
  const direction: AssessmentComparison["direction"] =
    gain === null ? "incomplete" : gain > 0 ? "improved" : gain < 0 ? "declined" : "unchanged";

  const themes: AssessmentTheme[] = ["air", "sampah", "energi", "sdg"];
  const byTheme = themes.map((theme) => {
    const preQuestions = preDefinition.questions.filter((question) => question.theme === theme);
    const postQuestions = postDefinition.questions.filter((question) => question.theme === theme);
    return {
      theme,
      label: THEME_LABELS[theme],
      preCorrect: countCorrect(preQuestions, pre?.answers),
      postCorrect: countCorrect(postQuestions, post?.answers),
      total: Math.max(preQuestions.length, postQuestions.length),
    };
  });

  const outcomeIds = Array.from(
    new Set([
      ...preDefinition.questions.flatMap((question) => question.outcomeIds),
      ...postDefinition.questions.flatMap((question) => question.outcomeIds),
    ]),
  ).sort();

  const byOutcome = outcomeIds.map((outcomeId) => {
    const preQuestions = preDefinition.questions.filter((question) => question.outcomeIds.includes(outcomeId));
    const postQuestions = postDefinition.questions.filter((question) => question.outcomeIds.includes(outcomeId));
    return {
      outcomeId,
      preCorrect: countCorrect(preQuestions, pre?.answers),
      postCorrect: countCorrect(postQuestions, post?.answers),
      total: Math.max(preQuestions.length, postQuestions.length),
    };
  });

  return { preScore, postScore, gain, direction, byTheme, byOutcome };
}

/** Ready-to-render feedback for one answered question. */
export function buildAnswerFeedback(result: AssessmentQuestionResult): {
  verdict: "Benar" | "Salah" | "Belum dijawab";
  body: string;
  explanation: string;
  source?: AssessmentSource;
} {
  return {
    verdict: result.status === "correct" ? "Benar" : result.status === "unanswered" ? "Belum dijawab" : "Salah",
    body: result.feedback,
    explanation: result.explanation,
    source: result.source,
  };
}