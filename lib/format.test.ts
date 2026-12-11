import { describe, expect, it } from "vitest";
import { inr, inrCompact, pct } from "./format";

describe("inr", () => {
  it("uses Indian grouping and 2 decimals", () => {
    expect(inr(123456.78)).toBe("₹1,23,456.78");
    expect(inr(10000000)).toBe("₹1,00,00,000.00");
    expect(inr(0)).toBe("₹0.00");
  });
  it("formats negatives", () => {
    expect(inr(-1500.5)).toBe("-₹1,500.50");
  });
});

describe("pct", () => {
  it("formats ratios", () => expect(pct(0.256)).toBe("25.6%"));
});

describe("inrCompact", () => {
  it("uses Indian units", () => {
    expect(inrCompact(950)).toBe("₹950");
    expect(inrCompact(14235.85)).toBe("₹14.2K");
    expect(inrCompact(340000)).toBe("₹3.4L");
    expect(inrCompact(12000000)).toBe("₹1.2Cr");
    expect(inrCompact(-2000)).toBe("-₹2K");
  });
});
