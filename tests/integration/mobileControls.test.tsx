import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { VirtualController } from "@/features/game-ui/VirtualController";
import { InteractButton } from "@/features/game-ui/InteractButton";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import type { PlayerInputPayload } from "@/game/bridge/events";
import type { InteractTarget } from "@/stores/appStore";

type Input = PlayerInputPayload;

function capture(): { received: Input[]; off: () => void } {
  const received: Input[] = [];
  const off = gameBridge.on(GAME_EVENTS.PLAYER_INPUT, (payload) => received.push(payload));
  return { received, off };
}

beforeEach(() => {
  /* nothing persisted by these components */
});

afterEach(() => cleanup());

describe("analog joystick (Phase 8 mobile controls)", () => {
  it("switches between joystick and D-pad without losing the keyboard path", () => {
    render(<VirtualController />);
    // D-pad remains the default so desktop keyboard habits never regress.
    expect(screen.getByRole("button", { name: /Bergerak ke atas/i })).toBeTruthy();
    expect(screen.queryByTestId("virtual-joystick")).toBeNull();

    fireEvent.click(screen.getByTestId("control-mode-joystick"));
    expect(screen.getByTestId("virtual-joystick")).toBeTruthy();
    expect(screen.getByTestId("control-mode-joystick").getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByTestId("control-mode-dpad"));
    expect(screen.queryByTestId("virtual-joystick")).toBeNull();
    expect(screen.getByRole("button", { name: /Bergerak ke atas/i })).toBeTruthy();
  });

  it("emits a normalized analog axis while dragging and resets on release", () => {
    const { received, off } = capture();
    render(<VirtualController />);
    fireEvent.click(screen.getByTestId("control-mode-joystick"));

    const base = screen.getByTestId("virtual-joystick");
    // jsdom reports a zero-size rect; stub a centered 112px pad so pointer math is real.
    base.getBoundingClientRect = () => ({
      left: 0, top: 0, right: 112, bottom: 112, width: 112, height: 112, x: 0, y: 0, toJSON: () => ({}),
    }) as DOMRect;

    fireEvent.pointerDown(base, { pointerId: 7, clientX: 56, clientY: 20 });
    expect(received.length).toBeGreaterThan(0);
    const last = received[received.length - 1];
    expect(last.axisY).toBeLessThan(0);
    expect(Math.abs(last.axisX ?? 0)).toBeLessThan(0.2);

    fireEvent.pointerUp(base, { pointerId: 7 });
    const released = received[received.length - 1];
    expect(released.axisX).toBe(0);
    expect(released.axisY).toBe(0);
    off();
  });

  it("applies a deadzone so a near-center drag does not move the player", () => {
    const { received, off } = capture();
    render(<VirtualController />);
    fireEvent.click(screen.getByTestId("control-mode-joystick"));
    const base = screen.getByTestId("virtual-joystick");
    base.getBoundingClientRect = () => ({
      left: 0, top: 0, right: 112, bottom: 112, width: 112, height: 112, x: 0, y: 0, toJSON: () => ({}),
    }) as DOMRect;

    fireEvent.pointerDown(base, { pointerId: 3, clientX: 57, clientY: 57 });
    // A near-center drag stays inside the deadzone: nothing moves the player.
    expect(received.every((payload) => (payload.axisX ?? 0) === 0 && (payload.axisY ?? 0) === 0)).toBe(true);
    off();
  });

  it("supports keyboard driving of the joystick and releases on key up", () => {
    const { received, off } = capture();
    render(<VirtualController />);
    fireEvent.click(screen.getByTestId("control-mode-joystick"));
    const base = screen.getByTestId("virtual-joystick");

    fireEvent.keyDown(base, { key: "ArrowRight" });
    expect(received[received.length - 1].axisX).toBe(1);
    fireEvent.keyUp(base, { key: "ArrowRight" });
    expect(received[received.length - 1].axisX).toBe(0);
    off();
  });

  it("releases movement when the controller becomes disabled (pause)", () => {
    const { received, off } = capture();
    const { rerender } = render(<VirtualController />);
    fireEvent.click(screen.getByTestId("control-mode-joystick"));
    const base = screen.getByTestId("virtual-joystick");
    base.getBoundingClientRect = () => ({
      left: 0, top: 0, right: 112, bottom: 112, width: 112, height: 112, x: 0, y: 0, toJSON: () => ({}),
    }) as DOMRect;

    fireEvent.pointerDown(base, { pointerId: 9, clientX: 100, clientY: 56 });
    expect(received[received.length - 1].axisX).toBeGreaterThan(0.5);
    rerender(<VirtualController disabled />);
    const tail = received[received.length - 1];
    expect(tail.axisX).toBe(0);
    expect(tail.axisY).toBe(0);
    off();
  });
});

describe("contextual interact button verb (Phase 8)", () => {
  it("names the action for the current object type", () => {
    const cases: Array<[InteractTarget["objectType"], RegExp]> = [
      ["npc", /Bicara · E/i],
      ["knowledge", /Baca · E/i],
      ["clue", /Periksa · E/i],
      ["eco", /Tanya · E/i],
    ];
    for (const [objectType, expected] of cases) {
      cleanup();
      render(
        <InteractButton
          target={{ objectId: "x", label: "Objek", prompt: "Periksa objek", objectType }}
        />,
      );
      expect(screen.getByText(expected)).toBeTruthy();
    }
  });

  it("keeps a disabled state with a discoverable message when nothing is near", () => {
    render(<InteractButton target={null} />);
    expect(screen.getByRole("button", { name: /Tidak ada objek/i })).toHaveProperty("disabled", true);
    expect(screen.getByText("Dekati objek")).toBeTruthy();
  });
});
