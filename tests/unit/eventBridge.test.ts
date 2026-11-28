import { describe, expect, it } from "vitest";
import { TypedEventBridge } from "@/game/bridge/eventBridge";

interface TestEvents {
  READY: { sceneKey: string };
}

describe("TypedEventBridge", () => {
  it("mengirim payload typed dan membersihkan listener", () => {
    const bridge = new TypedEventBridge<TestEvents>();
    const received: string[] = [];
    const unsubscribe = bridge.on("READY", (payload) => received.push(payload.sceneKey));

    bridge.emit("READY", { sceneKey: "WorldScene" });
    unsubscribe();
    bridge.emit("READY", { sceneKey: "Ignored" });

    expect(received).toEqual(["WorldScene"]);
  });
});
