import { beforeEach, describe, expect, it } from "vitest";
import { useAppStore } from "@/stores/appStore";

describe("useAppStore", () => {
  beforeEach(() => {
    useAppStore.getState().resetSession();
  });

  it("menavigasi dan membuka panel", () => {
    useAppStore.getState().navigate("world-map");
    useAppStore.getState().openPanel("learning");

    expect(useAppStore.getState().screen).toBe("world-map");
    expect(useAppStore.getState().activePanel).toBe("learning");
  });

  it("mencatat objek yang diperiksa tanpa duplicate state", () => {
    useAppStore.getState().recordVisit("clue-drain");
    useAppStore.getState().recordVisit("clue-drain");

    expect(Object.keys(useAppStore.getState().visitedObjects)).toEqual(["clue-drain"]);
  });
});
