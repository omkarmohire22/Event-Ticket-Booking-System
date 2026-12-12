import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AnimatedNumber } from "./AnimatedNumber";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function NumberHarness() {
  const [value, setValue] = useState(2);

  return (
    <>
      <AnimatedNumber value={value} />
      <button type="button" onClick={() => setValue(value + 1)}>
        Increase
      </button>
    </>
  );
}

describe("AnimatedNumber", () => {
  it("animates updated values without animating its initial value", () => {
    render(<NumberHarness />);

    expect(screen.getByText("2")).not.toHaveClass("number-enter");
    fireEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect(screen.getByText("3")).toHaveClass("number-enter");
  });

  it("does not animate updated values when reduced motion is preferred", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );

    render(<NumberHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Increase" }));

    expect(screen.getByText("3")).not.toHaveClass("number-enter");
  });
});
