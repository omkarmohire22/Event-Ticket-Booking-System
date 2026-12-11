import { describe, expect, it } from "vitest";
import { formatCurrency } from "./formatCurrency";

describe("formatCurrency", () => {
  it("formats valid amounts using Indian rupee formatting", () => {
    expect(formatCurrency(499)).toBe("₹499.00");
  });

  it("returns a placeholder for invalid amounts", () => {
    expect(formatCurrency("not-a-price")).toBe("—");
  });
});
