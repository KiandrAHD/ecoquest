import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PreTest } from "@/features/education/PreTest";
import { PostTest } from "@/features/education/PostTest";
import { LearningReport } from "@/features/education/LearningReport";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { PRE_TEST } from "@/data/assessment";
import { FIRST_MISSION_ID } from "@/data/missionDefinitions";
import type { AssessmentAttempt } from "@/domain/types";

function resetStores(): void {
  useAppStore.getState().resetSession();
  useGameStore.setState({ ...createDefaultDomainState(), saveStatus: "idle", lastSavedAt: null, hydrated: true });
  localStorage.clear();
}

function attempt(phase: "pre" | "post", score: number, correct: number): AssessmentAttempt {
  return {
    id: `assessment-${phase}-test`,
    phase,
    answers: {},
    correct,
    total: 11,
    score,
    completedAt: new Date("2026-01-01T10:00:00Z").toISOString(),
  };
}

beforeEach(resetStores);
afterEach(() => {
  cleanup();
  resetStores();
});

describe("Pre-test flow", () => {
  it("mewajibkan semua pertanyaan dijawab sebelum submit", () => {
    render(<PreTest />);
    expect(screen.getByRole("button", { name: /kumpulkan jawaban/i })).toBeDisabled();
  });

  it("menilai jawaban aktual dan menyimpan attempt", async () => {
    const user = userEvent.setup();
    const { container } = render(<PreTest />);

    for (const question of PRE_TEST.questions) {
      const input = container.querySelector<HTMLInputElement>(
        `input[name="${question.id}"][value="${question.correctOptionId}"]`,
      );
      expect(input).not.toBeNull();
      await user.click(input!);
    }

    await user.click(screen.getByRole("button", { name: /kumpulkan jawaban/i }));

    const stored = useGameStore.getState().assessments.pre;
    expect(stored).not.toBeNull();
    expect(stored?.score).toBe(100);
    expect(stored?.correct).toBe(PRE_TEST.questions.length);
    expect(stored?.completedAt).toBeTruthy();

    // Feedback per question is shown, not just "Benar".
    expect(screen.getByText(/kategori Sangat baik/i)).toBeInTheDocument();
    expect(screen.getAllByText("Benar")).toHaveLength(PRE_TEST.questions.length);
    expect(screen.getAllByText(/Materi terkait/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^Sumber:/i).length).toBeGreaterThan(0);
  });

  it("melanjutkan ke misi pertama setelah pre-test", async () => {
    const user = userEvent.setup();
    const { container } = render(<PreTest />);

    for (const question of PRE_TEST.questions) {
      await user.click(
        container.querySelector<HTMLInputElement>(
          `input[name="${question.id}"][value="${question.correctOptionId}"]`,
        )!,
      );
    }
    await user.click(screen.getByRole("button", { name: /kumpulkan jawaban/i }));
    await user.click(screen.getByRole("button", { name: /mulai misi 01/i }));

    expect(useAppStore.getState().screen).toBe("game-prototype");
    expect(useAppStore.getState().selectedMissionId).toBe(FIRST_MISSION_ID);
    expect(useGameStore.getState().progression.missions[FIRST_MISSION_ID].status).toBe("in-progress");
  });
});

describe("Post-test gating", () => {
  it("menolak dimulai sebelum ketiga misi selesai", () => {
    render(<PostTest />);
    expect(screen.getByRole("heading", { name: /belum bisa dimulai/i })).toBeInTheDocument();
  });

  it("menampilkan form setelah ketiga misi selesai", () => {
    const state = useGameStore.getState();
    const missions = { ...state.progression.missions };
    for (const id of Object.keys(missions) as Array<keyof typeof missions>) {
      missions[id] = { ...missions[id], status: "completed" };
    }
    act(() => {
      useGameStore.setState({ progression: { missions } });
    });

    render(<PostTest />);
    expect(screen.getByRole("heading", { name: /post-test ecoquest/i })).toBeInTheDocument();
  });
});

describe("Learning report", () => {
  it("menampilkan Not Completed saat assessment belum dikerjakan", () => {
    render(<LearningReport />);
    expect(screen.getAllByText("Belum dikerjakan").length).toBeGreaterThan(0);
    expect(screen.getByText(/Belum bisa dibandingkan/i)).toBeInTheDocument();
    expect(screen.getByText(/assessment internal ECOQUEST/i)).toBeInTheDocument();
  });

  it("menampilkan perbandingan skor nyata pre dan post", () => {
    act(() => {
      useGameStore.setState({
        assessments: { pre: attempt("pre", 60, 7), post: attempt("post", 80, 9) },
      });
    });

    render(<LearningReport />);
    expect(screen.getByText(/\+20 poin persentase/i)).toBeInTheDocument();
    expect(screen.getAllByText(/60\/100/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/80\/100/).length).toBeGreaterThan(0);
  });
});