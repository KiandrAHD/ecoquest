import { describe, expect, it } from "vitest";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { createInitialProgression, startMission, transitionObjective } from "@/engine/mission";
import { findGridPath } from "@/game/systems/navigation/gridAStar";
import { selectActiveObjective } from "@/game/systems/navigation/activeObjective";

describe("active objective selector", () => {
  it("memilih objective in-progress sebelum available", () => {
    const definition = getMissionDefinition("save-our-river")!;
    const initial = createInitialProgression([definition]);
    const active = startMission(initial.missions[definition.id]);
    // knowledge-eco diberi status in-progress; clue-drain tetap available lebih dulu.
    const progress = transitionObjective(active, "knowledge-eco", "in-progress");
    const selected = selectActiveObjective(definition, progress);

    expect(selected?.id).toBe("knowledge-eco");
    expect(selected?.status).toBe("in-progress");
    expect(selectActiveObjective(definition, { ...progress, status: "available" })).toBeNull();
  });

  it("kembali null saat semua objective selesai", () => {
    const definition = getMissionDefinition("save-our-river")!;
    const initial = createInitialProgression([definition]);
    const active = startMission(initial.missions[definition.id]);
    const done = definition.objectives.reduce(
      (mission, objective) => transitionObjective(mission, objective.id, "in-progress"),
      active,
    );
    const completed = definition.objectives.reduce(
      (mission, objective) => transitionObjective(mission, objective.id, "completed"),
      done,
    );
    expect(selectActiveObjective(definition, completed)).toBeNull();
  });

  it("mengikuti urutan definisi saat status sama", () => {
    const definition = getMissionDefinition("save-our-river")!;
    const initial = createInitialProgression([definition]);
    const active = startMission(initial.missions[definition.id]);
    expect(selectActiveObjective(definition, active)?.id).toBe("clue-drain");
  });
});

describe("grid A* navigation", () => {
  const open = { width: 5, height: 5, isWalkable: () => true };

  it("menemukan jalur dan menghindari obstacle", () => {
    const path = findGridPath({ x: 0, y: 0 }, { x: 4, y: 0 }, {
      ...open,
      isWalkable: ({ x, y }) => !(x === 2 && y < 4),
    });
    expect(path?.[0]).toEqual({ x: 0, y: 0 });
    expect(path?.at(-1)).toEqual({ x: 4, y: 0 });
    expect(path).not.toContainEqual({ x: 2, y: 0 });
  });

  it("mengembalikan null jika goal terblokir", () => {
    const blocked = findGridPath({ x: 0, y: 0 }, { x: 2, y: 2 }, {
      ...open,
      isWalkable: ({ x, y }) => !(x === 2 && y === 2),
    });
    expect(blocked).toBeNull();
  });

  it("mengembalikan null jika goal tidak terjangkau", () => {
    const wall = findGridPath({ x: 0, y: 0 }, { x: 2, y: 0 }, {
      ...open,
      // Dinding penuh di kolom x=1 memisahkan start dari goal.
      isWalkable: ({ x }) => x !== 1,
    });
    expect(wall).toBeNull();
  });

  it("menolak koordinat di luar grid atau bukan integer", () => {
    expect(findGridPath({ x: -1, y: 0 }, { x: 4, y: 4 }, open)).toBeNull();
    expect(findGridPath({ x: 0, y: 0 }, { x: 4, y: 5 }, open)).toBeNull();
    expect(findGridPath({ x: 0.5, y: 0 }, { x: 4, y: 4 }, open)).toBeNull();
  });

  it("menolak diagonal yang menembus sudut", () => {
    expect(findGridPath({ x: 0, y: 0 }, { x: 1, y: 1 }, {
      ...open,
      allowDiagonal: true,
      isWalkable: ({ x, y }) => !(x === 1 && y === 0) && !(x === 0 && y === 1),
    })).toBeNull();
  });
});
