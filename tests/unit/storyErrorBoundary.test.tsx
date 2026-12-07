import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoryErrorBoundary } from "@/features/story-mode/StoryErrorBoundary";

let shouldThrow = true;

function FlakyChild() {
  if (shouldThrow) throw new TypeError("Cannot read properties of undefined (reading 'toString')");
  return <p data-testid="recovered">Dunia pulih</p>;
}

beforeEach(() => {
  shouldThrow = true;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("StoryErrorBoundary", () => {
  it("contains a child render crash and offers retry / return to menu", async () => {
    const onReturnToMenu = vi.fn();
    render(
      <StoryErrorBoundary onReturnToMenu={onReturnToMenu}>
        <FlakyChild />
      </StoryErrorBoundary>,
    );

    expect(screen.getByText("Petualangan terganggu sebentar")).toBeTruthy();
    shouldThrow = false;
    await userEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(screen.getByTestId("recovered")).toBeTruthy();
  });

  it("returns to the menu from the fallback", async () => {
    const onReturnToMenu = vi.fn();
    render(
      <StoryErrorBoundary onReturnToMenu={onReturnToMenu}>
        <FlakyChild />
      </StoryErrorBoundary>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Kembali ke Menu" }));
    expect(onReturnToMenu).toHaveBeenCalledTimes(1);
  });
});
