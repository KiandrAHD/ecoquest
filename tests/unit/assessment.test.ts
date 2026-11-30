import { describe, expect, it } from "vitest";
import { POST_TEST, PRE_TEST } from "@/data/assessment";
import {
  categorizeScore,
  compareAssessments,
  createAssessmentAttempt,
  evaluateAssessment,
  type AssessmentAnswers,
  type AssessmentDefinition,
} from "@/engine/assessment";
import type { AssessmentAttempt } from "@/domain/types";

function correctAnswers(definition: AssessmentDefinition): AssessmentAnswers {
  return Object.fromEntries(definition.questions.map((question) => [question.id, question.correctOptionId]));
}

function attempt(definition: AssessmentDefinition, scoreTarget: number): AssessmentAttempt {
  // Build an attempt whose stored score is authoritative for comparison tests.
  return {
    id: `attempt-${definition.phase}-${scoreTarget}`,
    phase: definition.phase,
    answers: correctAnswers(definition),
    correct: scoreTarget,
    total: 100,
    score: scoreTarget,
    completedAt: new Date(0).toISOString(),
  };
}

describe("assessment data integrity", () => {
  it("setiap kunci jawaban ada di daftar opsi (pre & post)", () => {
    for (const definition of [PRE_TEST, POST_TEST]) {
      for (const question of definition.questions) {
        expect(question.options.some((option) => option.id === question.correctOptionId)).toBe(true);
      }
    }
  });

  it("pre-test dan post-test mengukur kumpulan outcome yang sama", () => {
    const preOutcomes = new Set(PRE_TEST.questions.flatMap((question) => question.outcomeIds));
    const postOutcomes = new Set(POST_TEST.questions.flatMap((question) => question.outcomeIds));
    expect([...postOutcomes].sort()).toEqual([...preOutcomes].sort());
  });

  it("post-test memakai urutan berbeda dari pre-test", () => {
    expect(POST_TEST.questions.map((question) => question.id)).not.toEqual(
      PRE_TEST.questions.map((question) => question.id),
    );
  });

  it("setiap pertanyaan punya feedback benar, feedback salah, dan penjelasan", () => {
    for (const definition of [PRE_TEST, POST_TEST]) {
      for (const question of definition.questions) {
        expect(question.correctFeedback.length).toBeGreaterThan(10);
        expect(question.incorrectFeedback.length).toBeGreaterThan(10);
        expect(question.explanation.length).toBeGreaterThan(10);
      }
    }
  });
});

describe("evaluateAssessment", () => {
  it("skor 100 ketika semua jawaban benar", () => {
    const result = evaluateAssessment(PRE_TEST, correctAnswers(PRE_TEST));
    expect(result.correct).toBe(PRE_TEST.questions.length);
    expect(result.total).toBe(PRE_TEST.questions.length);
    expect(result.score).toBe(100);
    expect(result.category).toBe("Sangat baik");
    expect(result.unansweredCount).toBe(0);
  });

  it("skor 0 dan semua ditandai belum dijawab saat jawaban kosong", () => {
    const result = evaluateAssessment(PRE_TEST, {});
    expect(result.score).toBe(0);
    expect(result.correct).toBe(0);
    expect(result.unansweredCount).toBe(result.total);
    expect(result.perQuestion.every((entry) => entry.status === "unanswered")).toBe(true);
  });

  it("menghitung skor dari jawaban aktual, bukan dari nilai yang dikirim", () => {
    const answers = correctAnswers(PRE_TEST);
    const first = PRE_TEST.questions[0];
    const wrong = first.options.find((option) => option.id !== first.correctOptionId)!;
    answers[first.id] = wrong.id;

    const result = evaluateAssessment(PRE_TEST, answers);
    const expectedCorrect = PRE_TEST.questions.length - 1;
    expect(result.correct).toBe(expectedCorrect);
    expect(result.score).toBe(Math.round((expectedCorrect / PRE_TEST.questions.length) * 100));
    expect(result.perQuestion[0].status).toBe("incorrect");
  });

  it("deterministik: input sama menghasilkan output sama", () => {
    const first = evaluateAssessment(POST_TEST, correctAnswers(POST_TEST));
    const second = evaluateAssessment(POST_TEST, correctAnswers(POST_TEST));
    expect(second).toEqual(first);
  });
});

describe("categorizeScore", () => {
  it("menerapkan ambang transparan", () => {
    expect(categorizeScore(100)).toBe("Sangat baik");
    expect(categorizeScore(85)).toBe("Sangat baik");
    expect(categorizeScore(84)).toBe("Baik");
    expect(categorizeScore(70)).toBe("Baik");
    expect(categorizeScore(69)).toBe("Cukup");
    expect(categorizeScore(50)).toBe("Cukup");
    expect(categorizeScore(49)).toBe("Perlu belajar lagi");
  });
});

describe("compareAssessments", () => {
  it("belum bisa dibandingkan saat salah satu attempt tidak ada", () => {
    const pre = attempt(PRE_TEST, 60);
    const result = compareAssessments(pre, null, PRE_TEST, POST_TEST);
    expect(result.gain).toBeNull();
    expect(result.direction).toBe("incomplete");
  });

  it("menghitung learning gain sebagai selisih poin persentase", () => {
    const result = compareAssessments(attempt(PRE_TEST, 60), attempt(POST_TEST, 80), PRE_TEST, POST_TEST);
    expect(result.gain).toBe(20);
    expect(result.direction).toBe("improved");
  });

  it("menandai penurunan tanpa menyembunyikannya", () => {
    const result = compareAssessments(attempt(PRE_TEST, 80), attempt(POST_TEST, 70), PRE_TEST, POST_TEST);
    expect(result.gain).toBe(-10);
    expect(result.direction).toBe("declined");
  });

  it("memecah hasil per tema dari kunci jawaban aktual", () => {
    const result = compareAssessments(attempt(PRE_TEST, 60), attempt(POST_TEST, 80), PRE_TEST, POST_TEST);
    const air = result.byTheme.find((theme) => theme.theme === "air");
    expect(air?.total).toBe(3);
    // The helper attempt contains all-correct answers regardless of stored score.
    expect(air?.preCorrect).toBe(3);
    expect(air?.postCorrect).toBe(3);
  });
});

describe("createAssessmentAttempt", () => {
  it("menyimpan jawaban dan recompute skor", () => {
    const created = createAssessmentAttempt(PRE_TEST, correctAnswers(PRE_TEST), () => new Date("2026-01-02T03:04:05Z"));
    expect(created.phase).toBe("pre");
    expect(created.score).toBe(100);
    expect(created.total).toBe(PRE_TEST.questions.length);
    expect(created.completedAt).toBe("2026-01-02T03:04:05.000Z");
    expect(Object.keys(created.answers)).toHaveLength(PRE_TEST.questions.length);
  });
});