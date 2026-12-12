import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RouteErrorBoundary } from "./RouteErrorBoundary";

function BrokenRoute(): never {
  throw new Error("Render failed");
}

describe("route error boundary", () => {
  it("replaces a failed route with a clear recovery page", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <RouteErrorBoundary>
        <BrokenRoute />
      </RouteErrorBoundary>,
    );

    expect(
      screen.getByRole("heading", { name: "Something went wrong" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Reload page" })).toBeVisible();
  });
});
