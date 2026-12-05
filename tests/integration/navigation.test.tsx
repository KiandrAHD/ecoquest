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
    expect(await screen.findAllByRole("button", { name: /^Distrik .*: /i })).toHaveLength(6);
  });

  it("membuka detail distrik, bukan seluruh daftar misi", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik sungai/i }))[0]);
    await user.click(screen.getByRole("button", { name: /lihat detail distrik/i }));

    expect(useAppStore.getState().screen).toBe("district-detail");
    expect(await screen.findByRole("heading", { level: 1, name: /distrik sungai/i })).toBeInTheDocument();
    // Only Mission 01 content: none of the other five chapter titles appear.
    expect(screen.getAllByText("Selamatkan Sungai Kita").length).toBeGreaterThan(0);
    expect(screen.queryByText("Kampung Minim Sampah")).not.toBeInTheDocument();
    expect(screen.queryByText("Energi untuk Masa Depan")).not.toBeInTheDocument();
    expect(screen.queryByText(/tiga misi utama/i)).not.toBeInTheDocument();
  });

  it("menampilkan enam bab pada campaign overview terpisah", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik sungai/i }))[0]);
    await user.click(screen.getByRole("button", { name: /lihat detail distrik/i }));
    await user.click(screen.getByRole("button", { name: /enam bab petualangan/i }));

    expect(useAppStore.getState().screen).toBe("mission-select");
    expect(screen.getByRole("heading", { level: 1, name: /enam bab petualangan/i })).toBeInTheDocument();
    for (const title of ["Selamatkan Sungai Kita", "Kampung Minim Sampah", "Pelajaran Air Bersih", "Tumbuhkan Kembali Hijau", "Energi untuk Masa Depan", "Kota Sirkular"]) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }
  });

  it("menjaga misi terkunci tidak dapat dibuka", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik pasar/i }))[0]);
    await user.click(screen.getByRole("button", { name: /lihat detail distrik/i }));

    // The locked district page is readable, but gameplay stays unreachable.
    expect(await screen.findByRole("heading", { level: 1, name: /distrik pasar/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /lihat detail misi/i })).not.toBeInTheDocument();
    expect(screen.getByText(/distrik ini masih terkunci/i)).toBeInTheDocument();
  });

  it("menolak direct navigation ke misi terkunci", () => {
    useAppStore.getState().selectDistrict("market");
    // A locked mission cannot even become the selection.
    useAppStore.getState().selectMission("zero-waste-neighborhood");
    useAppStore.getState().navigate("district-mission");
    expect(useAppStore.getState().selectedMissionId).toBeNull();
    expect(useAppStore.getState().screen).toBe("world-map");
  });

  it("menolak misi yang tidak cocok dengan distrik terpilih", () => {
    const progression = useGameStore.getState().progression;
    useGameStore.setState({
      progression: {
        ...progression,
        missions: {
          ...progression.missions,
          "zero-waste-neighborhood": { ...progression.missions["zero-waste-neighborhood"], status: "available" },
        },
      },
    });
    useAppStore.getState().selectDistrict("river");
    expect(useAppStore.getState().selectedMissionId).toBeNull();
    useAppStore.getState().navigate("district-mission");
    expect(useAppStore.getState().screen).toBe("world-map");
  });

  it("membuka game prototype dan menampilkan container Phaser", async () => {
    const user = userEvent.setup();
    render(<App />);
    act(() => seedPreTest());

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik sungai/i }))[0]);
    await user.click(screen.getByRole("button", { name: /lihat detail distrik/i }));
    await user.click(screen.getByRole("button", { name: /lihat detail misi/i }));
    await user.click(screen.getByRole("button", { name: /mulai misi/i }));

    expect(useAppStore.getState().screen).toBe("game-prototype");
    expect(useAppStore.getState().selectedMissionId).toBe("save-our-river");
    expect(await screen.findByTestId("phaser-container")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /jeda/i })).toBeInTheDocument();
  });

  it("mengarahkan pemain baru ke pre-test sebelum misi pertama", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik sungai/i }))[0]);
    await user.click(screen.getByRole("button", { name: /lihat detail distrik/i }));
    await user.click(screen.getByRole("button", { name: /lihat detail misi/i }));
    await user.click(screen.getByRole("button", { name: /mulai misi/i }));

    expect(useAppStore.getState().screen).toBe("pre-test");
    expect(screen.getByRole("heading", { name: /pre-test ecoquest/i })).toBeInTheDocument();
  });
});