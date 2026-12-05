import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getLesson, getLessonMissionLabel, resolveLearningId } from "@/data/learningContent";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { buildEducationMap } from "@/game/art/educationDistrict";
import { getMissionWorld } from "@/game/config/missionWorldRegistry";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { useGameStore } from "@/stores/gameStore";

const MISSION_ID = "clean-water-lessons" as const;
const definition = getMissionDefinition(MISSION_ID)!;

function resetStore(): void {
  localStorage.clear();
  useGameStore.setState({ ...createDefaultDomainState(), saveStatus: "idle", lastSavedAt: null, hydrated: true });
  const state = useGameStore.getState();
  useGameStore.setState({
    progression: {
      missions: {
        ...state.progression.missions,
        [MISSION_ID]: { ...state.progression.missions[MISSION_ID], status: "available" },
      },
    },
  });
}

beforeEach(resetStore);
afterEach(resetStore);

describe("Mission 03 hotspot registry", () => {
  it("registry, definition, dan world build memiliki id objective sama", () => {
    const expected = definition.objectives.map((objective) => objective.id);
    expect([...getMissionWorld(MISSION_ID).objectiveIds]).toEqual(expected);

    // buildEducation needs Phaser only for drawing. Build map still verifies
    // coordinates/collision; registry test above covers runtime registration.
    const map = buildEducationMap();
    const classroomStand = map.groundAt(21.4, 11.0);
    expect(map.isWalkable(21, 11)).toBe(true);
    expect(Number.isFinite(classroomStand.x)).toBe(true);
    expect(Number.isFinite(classroomStand.y)).toBe(true);
  });

  it("hotspot kelas berada di depan bangunan, bukan di footprint sekolah", () => {
    const map = buildEducationMap();
    // School blocks rounded gx 22..25 and gy 8..10. Classroom stand point rounds
    // to (21,11), which remains walkable for full player approach.
    expect(map.isWalkable(21, 11)).toBe(true);
    expect(map.blocked.has("23,9")).toBe(false); // Props are added only while level builds.
  });
});

describe("Mission 03 learning ownership", () => {
  it("memetakan hotspot kelas hijau ke edu-awareness, bukan Mission 01", () => {
    expect(resolveLearningId("education-classroom")).toBe("edu-awareness");
    expect(getLessonMissionLabel(resolveLearningId("education-classroom"))).toBe("MISI 03");
    expect(getLesson(resolveLearningId("education-classroom"))?.title).toBe("Kelas Hijau dan Pendidikan Lingkungan");
  });

  it("memetakan lab ke edu-water", () => {
    expect(resolveLearningId("education-lab")).toBe("edu-water");
    expect(getLessonMissionLabel(resolveLearningId("education-lab"))).toBe("MISI 03");
    expect(getLesson(resolveLearningId("education-lab"))?.title).toBe("Memantau Kualitas Air");
  });

  it("tidak memetakan NPC tanpa materi menjadi materi Mission 01", () => {
    expect(resolveLearningId("education-teacher")).toBeNull();
  });

  it("mempertahankan mapping Mission 01 dan Mission 02", () => {
    expect(resolveLearningId("clue-drain")).toBe("clue-drain");
    expect(resolveLearningId("market-sorting")).toBe("market-sorting");
    expect(getLessonMissionLabel(resolveLearningId("market-sorting"))).toBe("MISI 02");
  });
});

describe("Mission 03 objective progression", () => {
  it("interaksi kelas lalu learning menyelesaikan objective pertama", () => {
    const store = useGameStore.getState();
    store.startMission(MISSION_ID);
    store.recordDiscovery("education-classroom");
    expect(useGameStore.getState().progression.missions[MISSION_ID].objectives["education-classroom"]).toBe("in-progress");

    // Production panel passes edu-awareness; store also normalizes raw hotspot ids.
    useGameStore.getState().completeLearning("edu-awareness");
    const state = useGameStore.getState();
    expect(state.learning.completedIds).toContain("edu-awareness");
    expect(state.learning.completedIds).not.toContain("education-classroom");
    expect(state.progression.missions[MISSION_ID].objectives["education-classroom"]).toBe("completed");
  });

  it("completeLearning raw hotspot id tetap aman untuk event lama", () => {
    useGameStore.getState().startMission(MISSION_ID);
    useGameStore.getState().recordDiscovery("education-classroom");
    useGameStore.getState().completeLearning("education-classroom");
    const state = useGameStore.getState();
    expect(state.learning.completedIds).toContain("edu-awareness");
    expect(state.progression.missions[MISSION_ID].objectives["education-classroom"]).toBe("completed");
  });

  it("interaksi berulang tidak memajukan objective sebelum learning selesai", () => {
    useGameStore.getState().startMission(MISSION_ID);
    useGameStore.getState().recordDiscovery("education-classroom");
    useGameStore.getState().recordDiscovery("education-classroom");
    expect(useGameStore.getState().progression.missions[MISSION_ID].objectives["education-classroom"]).toBe("in-progress");
  });

  it("menyelesaikan tiga objective sesuai urutan interaksi dan learning", () => {
    useGameStore.getState().startMission(MISSION_ID);
    useGameStore.getState().recordDiscovery("education-classroom");
    useGameStore.getState().completeLearning("edu-awareness");
    useGameStore.getState().recordDiscovery("education-lab");
    useGameStore.getState().completeLearning("edu-water");
    useGameStore.getState().recordDiscovery("education-teacher");

    expect(useGameStore.getState().progression.missions[MISSION_ID].objectives).toEqual({
      "education-classroom": "completed",
      "education-lab": "completed",
      "education-teacher": "completed",
    });
  });
});
