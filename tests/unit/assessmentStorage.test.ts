import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  GAME_SAVE_KEY,
  createDefaultDomainState,
  loadGameSave,
  normalizeGameSave,
  saveGameSave,
} from "@/services/storage/gameSave";
import { PRE_TEST } from "@/data/assessment";
import type { AssessmentAnswers } from "@/engine/assessment";

function correctAnswers(): AssessmentAnswers {
  return Object.fromEntries(PRE_TEST.questions.map((question) => [question.id, question.correctOptionId]));
}

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("assessment persistence", () => {
  it("save lama tanpa field assessments dimigrasi ke state aman", () => {
    const migrated = normalizeGameSave({ version: 4, state: {} });
    expect(migrated.assessments).toEqual({ pre: null, post: null });
  });

  it("menghitung ulang skor dari jawaban, bukan mempercayai skor tersimpan", () => {
    const normalized = normalizeGameSave({
      version: 5,
      state: {
        assessments: {
          pre: {
            id: "x",
            phase: "pre",
            answers: correctAnswers(),
            correct: 0,
            total: 11,
            score: 0,
            completedAt: new Date(0).toISOString(),
          },
        },
      },
    });
    expect(normalized.assessments.pre?.score).toBe(100);
    expect(normalized.assessments.pre?.correct).toBe(PRE_TEST.questions.length);
  });

  it("menyimpan dan memuat attempt pre-test lewat LocalStorage", () => {
    const state = createDefaultDomainState();
    state.assessments.pre = {
      id: "assessment-pre-roundtrip",
      phase: "pre",
      answers: correctAnswers(),
      correct: PRE_TEST.questions.length,
      total: PRE_TEST.questions.length,
      score: 100,
      completedAt: new Date("2026-02-03T04:05:06Z").toISOString(),
    };

    expect(saveGameSave(state)).toBe(true);
    const loaded = loadGameSave();
    expect(loaded?.state.assessments.pre?.answers).toEqual(correctAnswers());
    expect(loaded?.state.assessments.pre?.score).toBe(100);
    expect(loaded?.state.assessments.post).toBeNull();
  });

  it("JSON rusak tidak melempar dan menghasilkan null", () => {
    localStorage.setItem(GAME_SAVE_KEY, "{not-json");
    expect(loadGameSave()).toBeNull();
  });

  it("jawaban tak dikenal tidak menggelembungkan skor", () => {
    const answers: AssessmentAnswers = {};
    for (const question of PRE_TEST.questions) answers[question.id] = "bogus-option";
    const normalized = normalizeGameSave({
      version: 5,
      state: { assessments: { pre: { phase: "pre", answers, score: 100 } } },
    });
    expect(normalized.assessments.pre?.score).toBe(0);
  });
});