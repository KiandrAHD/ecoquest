import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "@/app/App";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { DISTRICTS } from "@/data/districts";
import { getMission } from "@/data/missions";
import { PRE_TEST } from "@/data/assessment";
import type { MissionId } from "@/types";

/**
 * Phaser touches canvas/WebGL on import, which jsdom does not provide. These
 * tests only exercise React routing, so the game factory is stubbed exactly as
 * in the navigation suite.
 */
vi.mock("@/game/config/gameConfig", () => ({
  createGame: () => ({ destroy: vi.fn() }),
}));

/** Seeds a completed pre-test so the first-mission gate passes. */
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

/** Marks every mission up to and including `missionId` as reachable. */
function unlockThrough(missionId: MissionId): void {
  const order: MissionId[] = DISTRICTS.map((district) => district.missionId as MissionId);
  const index = order.indexOf(missionId);
  const progression = useGameStore.getState().progression;
  const missions = { ...progression.missions };
  order.slice(0, index + 1).forEach((id) => {
    missions[id] = { ...missions[id], status: id === missionId ? "available" : "completed" };
  });
  useGameStore.setState({ progression: { ...progression, missions } });
}

beforeEach(() => {
  useAppStore.getState().resetSession();
  useGameStore.setState({ ...createDefaultDomainState(), saveStatus: "idle", lastSavedAt: null, hydrated: true });
  localStorage.clear();
});

afterEach(() => cleanup());

describe("six district page flows", () => {
  for (const district of DISTRICTS) {
    const missionId = district.missionId as MissionId;
    const mission = getMission(missionId)!;

    it(`${district.name}: peta → detail distrik → detail misi → gameplay`, async () => {
      const user = userEvent.setup();
      render(<App />);
      // App hydrates on mount; seed the reachable campaign state afterwards.
      act(() => {
        seedPreTest();
        unlockThrough(missionId);
      });

      await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
      await user.click((await screen.findAllByRole("button", { name: new RegExp(district.name, "i") }))[0]);
      expect(useAppStore.getState().selectedDistrictId).toBe(district.id);
      await user.click(screen.getByRole("button", { name: /lihat detail distrik/i }));

      // Step 2: district detail page shows only this district's mission.
      expect(useAppStore.getState().screen).toBe("district-detail");
      expect(await screen.findByRole("heading", { level: 1, name: new RegExp(district.name, "i") })).toBeInTheDocument();
      expect(screen.getAllByText(mission.titleIndonesia).length).toBeGreaterThan(0);
      for (const other of DISTRICTS.filter((item) => item.id !== district.id)) {
        expect(screen.queryByText(getMission(other.missionId as MissionId)!.titleIndonesia)).not.toBeInTheDocument();
      }

      // Step 3: mission detail page for the same, single mission.
      await user.click(screen.getByRole("button", { name: /lihat detail misi/i }));
      expect(useAppStore.getState().screen).toBe("district-mission");
      expect(useAppStore.getState().selectedMissionId).toBe(missionId);
      expect(await screen.findByRole("heading", { level: 1, name: new RegExp(mission.titleIndonesia, "i") })).toBeInTheDocument();
      expect(screen.getByText(/briefing misi/i)).toBeInTheDocument();
      expect(screen.queryByRole("heading", { level: 1, name: /enam bab petualangan/i })).not.toBeInTheDocument();

      // Step 4: gameplay starts on the correct mission and district.
      await user.click(screen.getByRole("button", { name: /mulai misi|lanjutkan misi/i }));
      expect(useAppStore.getState().screen).toBe("game-prototype");
      expect(useAppStore.getState().selectedMissionId).toBe(missionId);
      expect(useAppStore.getState().selectedDistrictId).toBe(district.id);
      expect(await screen.findByTestId("phaser-container")).toBeInTheDocument();
    });
  }

  it("keeps a locked district readable but blocks its mission page", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik hijau/i }))[0]);
    await user.click(screen.getByRole("button", { name: /lihat detail distrik/i }));

    expect(await screen.findByRole("heading", { level: 1, name: /distrik hijau/i })).toBeInTheDocument();
    expect(screen.getByText(/distrik ini masih terkunci/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /lihat detail misi/i })).not.toBeInTheDocument();

    // Domain/UI gate: forcing the mission page falls back to the world map.
    act(() => useAppStore.getState().navigate("district-mission"));
    expect(useAppStore.getState().screen).toBe("world-map");
  });

  it("switching districts clears a stale mission selection", () => {
    unlockThrough("zero-waste-neighborhood");
    useAppStore.getState().selectDistrict("river");
    useAppStore.getState().selectMission("save-our-river");
    expect(useAppStore.getState().selectedMissionId).toBe("save-our-river");

    useAppStore.getState().selectDistrict("market");
    // River's mission must not survive into the market page.
    expect(useAppStore.getState().selectedMissionId).toBeNull();

    useAppStore.getState().selectMission("zero-waste-neighborhood");
    expect(useAppStore.getState().selectedDistrictId).toBe("market");
  });

  it("returns from gameplay to the same district page", async () => {
    const user = userEvent.setup();
    render(<App />);
    act(() => seedPreTest());

    await user.click(screen.getByRole("button", { name: /jelajahi dunia/i }));
    await user.click((await screen.findAllByRole("button", { name: /distrik sungai/i }))[0]);
    await user.click(screen.getByRole("button", { name: /lihat detail distrik/i }));
    await user.click(screen.getByRole("button", { name: /lihat detail misi/i }));
    await user.click(screen.getByRole("button", { name: /mulai misi/i }));

    await user.click(screen.getByRole("button", { name: /jeda permainan/i }));
    await user.click(screen.getByRole("button", { name: /keluar dari misi/i }));
    // Exit is guarded by a confirmation by default.
    await user.click(await screen.findByRole("button", { name: /ya, keluar misi/i }));

    expect(useAppStore.getState().screen).toBe("district-detail");
    expect(useAppStore.getState().selectedDistrictId).toBe("river");
  });
});
