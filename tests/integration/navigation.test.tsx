import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "@/app/App";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { PRE_TEST } from "@/data/assessment";

/**
 * Phaser reads canvas/WebGL contexts on module import, which jsdom does not
 * implement. The navigation suite never inspects the canvas, so the game factory
 * is stubbed. The real Phaser lifecycle is covered in `gameCanvas.test.tsx`
 * (mocked factory) and by manual browser verification (see TESTING.md).
 */
vi.mock("@/game/config/gameConfig", () => ({
  createGame: () => ({ destroy: vi.fn() }),
}));

const reset = (): void => {
  useAppStore.getState().resetSession();
  useGameStore.setState({ ...createDefaultDomainState(), saveStatus: "idle", lastSavedAt: null, hydrated: true });
  localStorage.clear();
};

/** Seeds a completed pre-test so the mission gate passes. */
function seedPreTest(): void {
  const state = useGameStore.getState();
  useGameStore.setState({
    assessments: {
      ...state.assessments,
      pre: {
        id: "assessment-pre-test",
        phase: "pre",
        answers: {},
        correct: 0,
        total: PRE_TEST.questions.length,
        score: 0,
        completedAt: new Date().toISOString(),
      },
    },
  });
}

beforeEach(() => {
  reset();
});

afterEach(() => {
  cleanup();
  reset();
});

describe("Navigasi prototype", () => {
  it("menampilkan landing page dengan CTA utama", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/masa depan ada di tanganmu/i);
    expect(screen.getByRole("button", { name: /mulai petualangan/i })).toBeInTheDocument();
  });

  it("berpindah dari landing ke main menu", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /mulai petualangan/i }));

    expect(useAppStore.getState().screen).toBe("menu");
    expect(
      screen.getByRole("heading", { name: /siap membantu nusantara valley\?/i }),
    ).toBeInTheDocument();
  });

  it("membuka peta dunia dan menampilkan enam distrik", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));

    expect(useAppStore.getState().screen).toBe("world-map");
    expect(await screen.findByRole("heading", { name: /peta dunia/i })).toBeInTheDocument();
    // Accessible district list mirrors the six markers rendered by Phaser.
    expect(await screen.findAllByRole("button", { name: /distrik/i })).toHaveLength(6);
  });

  it("menampilkan enam misi pada layar pilihan misi", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik sungai/i }))[0]);
    await user.click(screen.getByRole("button", { name: /pilih misi/i }));

    expect(useAppStore.getState().screen).toBe("mission-select");
    expect(screen.getByText("Selamatkan Sungai Kita")).toBeInTheDocument();
    expect(screen.getByText("Kampung Minim Sampah")).toBeInTheDocument();
    expect(screen.getByText("Energi untuk Masa Depan")).toBeInTheDocument();
    expect(screen.getByText("Pelajaran Air Bersih")).toBeInTheDocument();
    expect(screen.getByText("Tumbuhkan Kembali Hijau")).toBeInTheDocument();
    expect(screen.getByText("Kota Sirkular")).toBeInTheDocument();
  });

  it("menjaga misi terkunci tidak dapat dibuka", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik pasar/i }))[0]);

    expect(screen.queryByRole("button", { name: /pilih misi/i })).not.toBeInTheDocument();
    expect(screen.getByText(/selesaikan misi sebelumnya/i)).toBeInTheDocument();
  });

  it("membuka game prototype dan menampilkan container Phaser", async () => {
    const user = userEvent.setup();
    render(<App />);
    act(() => seedPreTest());

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik sungai/i }))[0]);
    await user.click(screen.getByRole("button", { name: /pilih misi/i }));
    await user.click(screen.getByRole("button", { name: /buka prototipe/i }));

    expect(useAppStore.getState().screen).toBe("game-prototype");
    expect(await screen.findByTestId("phaser-container")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /jeda/i })).toBeInTheDocument();
  });

  it("mengarahkan pemain baru ke pre-test sebelum misi pertama", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik sungai/i }))[0]);
    await user.click(screen.getByRole("button", { name: /pilih misi/i }));
    await user.click(screen.getByRole("button", { name: /buka prototipe/i }));

    expect(useAppStore.getState().screen).toBe("pre-test");
    expect(screen.getByRole("heading", { name: /pre-test ecoquest/i })).toBeInTheDocument();
  });
});