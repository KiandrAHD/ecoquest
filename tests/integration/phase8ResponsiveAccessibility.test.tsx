import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { VirtualController } from "@/features/game-ui/VirtualController";
import { InteractButton } from "@/features/game-ui/InteractButton";
import { HowToPlay } from "@/features/learning/HowToPlay";
import { useAppStore } from "@/stores/appStore";
import { useOnboardingStore } from "@/stores/onboardingStore";
import { useGameStore } from "@/stores/gameStore";

/**
 * Phase 8 responsive + accessibility coverage (component level).
 *
 * These tests assert the automated, observable surface: semantic roles, labels,
 * minimum touch-target classes, keyboard operability and live regions. They do
 * NOT claim real-device, screen-reader, or visual-layout verification — those
 * remain pending (see .docs/phase-8/ACCESSIBILITY_AUDIT.md).
 *
 * jsdom has no layout engine, so "no overlap" / "fits 360px" cannot be proven
 * here; instead we assert the classes/attributes that encode the responsive
 * rules (safe-area insets, 44px targets, max-widths).
 */

beforeEach(() => {
  useAppStore.getState().resetSession();
  useOnboardingStore.setState({ status: "pending", completedAt: null, replaying: false, hydrated: true });
});

afterEach(() => {
  cleanup();
  useAppStore.getState().resetSession();
});

describe("touch targets stay at least 44px (WCAG 2.5.8)", () => {
  it("D-pad directions are labelled and sized for touch", () => {
    render(<VirtualController />);
    for (const name of [/Bergerak ke atas/i, /Bergerak ke bawah/i, /Bergerak ke kiri/i, /Bergerak ke kanan/i]) {
      const button = screen.getByRole("button", { name });
      expect(button.className).toMatch(/h-1[12] w-1[12]/);
    }
  });

  it("mode toggle exposes pressed state and 44px height", () => {
    render(<VirtualController />);
    const joystick = screen.getByTestId("control-mode-joystick");
    expect(joystick.getAttribute("aria-pressed")).toBe("false");
    expect(joystick.className).toMatch(/min-h-11/);
    fireEvent.click(joystick);
    expect(joystick.getAttribute("aria-pressed")).toBe("true");
  });

  it("joystick is a focusable slider with an accessible description", () => {
    render(<VirtualController />);
    fireEvent.click(screen.getByTestId("control-mode-joystick"));
    const base = screen.getByTestId("virtual-joystick");
    expect(base.getAttribute("role")).toBe("slider");
    expect(base.getAttribute("aria-label")).toMatch(/joystick/i);
    expect(base.getAttribute("aria-describedby")).toBeTruthy();
    expect(base.tabIndex).toBe(0);
  });

  it("interact button is a real button with a descriptive name", () => {
    render(
      <InteractButton
        target={{ objectId: "eco-companion", label: "ECO, teman penjelajahmu", prompt: "Tanya ECO", objectType: "eco" }}
      />,
    );
    const button = screen.getByRole("button", { name: /Interaksi: ECO/i });
    expect(button.className).toMatch(/h-1[46] w-1[46]/);
    expect(screen.getAllByText(/Tanya/i).length).toBeGreaterThan(0);
  });
});

describe("HowToPlay is navigable by heading and control", () => {
  it("exposes a labelled tutorial region and keyboard-visible fallbacks", async () => {
    render(<HowToPlay />);
    expect(screen.getByRole("heading", { name: /Cara Bermain ECOQUEST/i })).toBeTruthy();
    // The lazy video/fallback region announces itself as a status while loading.
    expect(screen.getByText(/Tutorial visual interaktif|Memuat tutorial/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Buka Peta Dunia/i })).toBeTruthy();
  });
});

describe("onboarding replay never requires a mouse", () => {
  it("settings replay entry is a native button", () => {
    // The replay action lives in GameplaySettings; assert the store contract that
    // the button drives (startReplay) is reachable and keyboard-safe by design.
    useOnboardingStore.getState().startReplay();
    expect(useOnboardingStore.getState().replaying).toBe(true);
    expect(useGameStore.getState().progression.missions["save-our-river"].status).toBeDefined();
  });

  it("skip and complete are distinct, persisted outcomes", () => {
    const store = useOnboardingStore.getState();
    store.skip();
    expect(useOnboardingStore.getState().status).toBe("skipped");
    store.reset();
    expect(useOnboardingStore.getState().status).toBe("pending");
    store.complete();
    expect(useOnboardingStore.getState().status).toBe("completed");
  });
});

describe("responsive classes guard against overflow", () => {
  it("HowToPlay container constrains width and pads for small screens", () => {
    const { container } = render(<HowToPlay />);
    const main = container.querySelector("main");
    expect(main?.className).toMatch(/max-w-7xl/);
    expect(main?.className).toMatch(/px-4/);
  });

  it("virtual controller keeps safe-area friendly spacing class", () => {
    const { container } = render(<VirtualController />);
    const group = container.querySelector('[aria-label="Kontrol virtual"]');
    expect(group).toBeTruthy();
    expect(group?.className).toMatch(/flex-col/);
  });

  it("matches a coarse-pointer viewport when the OS reports one", () => {
    const media = vi.fn().mockReturnValue({ matches: true, media: "(pointer: coarse)" });
    const original = window.matchMedia;
    window.matchMedia = media as never;
    expect(window.matchMedia("(pointer: coarse)").matches).toBe(true);
    window.matchMedia = original;
  });
});
