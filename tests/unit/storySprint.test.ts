import { describe, expect, it } from "vitest";
import { createStoryStaminaState, stepStoryStamina, STORY_SPRINT_CONFIG } from "@/game/scenes/story/storyGeometry";

describe("Story sprint stamina", () => {
  it("drains while sprinting and regenerates after recovery delay", () => {
    let state = createStoryStaminaState();
    state = stepStoryStamina(state, { wantSprint: true, moving: true, dtMs: 100, nowMs: 1000 });
    expect(state.sprinting).toBe(true);
    expect(state.stamina).toBe(100 - STORY_SPRINT_CONFIG.drainPerSecond * 0.1);
    const drained = state.stamina;
    state = stepStoryStamina(state, { wantSprint: false, moving: false, dtMs: 100, nowMs: 1100 });
    expect(state.stamina).toBe(drained);
    state = stepStoryStamina(state, { wantSprint: false, moving: false, dtMs: 1000, nowMs: 2000 });
    expect(state.stamina).toBeGreaterThan(drained);
  });

  it("does not sprint from rest below minimum threshold after exhaustion", () => {
    let state = createStoryStaminaState();
    state = { ...state, stamina: 0, exhausted: true };
    state = stepStoryStamina(state, { wantSprint: true, moving: true, dtMs: 100, nowMs: 1000 });
    expect(state.sprinting).toBe(false);
  });
});
