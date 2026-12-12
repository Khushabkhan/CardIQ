import { describe, expect, it } from "vitest";
import { groupProducts, type RuleRow } from "./rewards";
import { parseAmount, rankCards } from "./advisor";

const row = (product: string, category: string, rate: number, pointValue: number, cap: number | null,
  forexPct: number | null, extra: Partial<RuleRow> = {}): RuleRow =>
  ({ issuer: "SAMPLE", product, category, rate, pointValue, cap, forexPct, verifiedOn: null, notes: "to be verified", ...extra });
// S: Shopping 5/₹100 cap 500, default 2, pv 0.25, forex 3.5%. T: default 4, pv 0.5, forex 2%. F: Fuel only.
const [F, S, T] = groupProducts([
  row("S", "default", 2, 0.25, null, 3.5), row("S", "Shopping", 5, 0.25, 500, 3.5),
  row("T", "default", 4, 0.5, null, 2), row("F", "Fuel", 10, 1, null, 3.5),
]);
const legs = (a: { legs: { spend: number; rate: number; points: number; capped: boolean }[] }) =>
  a.legs.map((l) => [l.spend, l.rate, l.points, l.capped]);

describe("rankCards", () => {
  it("cap partly used: only the remaining room earns (no fallback past a category cap)", () => {
    // ₹10,000 shopping on S, 300 of the 500 cap used: ₹4,000 × 5/100 = 200 pts (cap reached),
    // the other ₹6,000 earns nothing on S → 200 pts × 0.25 = ₹50.
    // T: 10,000 × 4/100 = 400 pts × 0.5 = ₹200 → best.
    const [best, s] = rankCards({ amount: 10000, category: "Shopping", international: false }, [S, T], { "SAMPLE|S|Shopping": 300 });
    expect([best.label, best.points, best.net]).toEqual(["T", 400, 200]);
    expect(legs(s)).toEqual([[4000, 5, 200, true], [6000, 0, 0, false]]);
    expect([s.points, s.value, s.capUsedBefore["SAMPLE|S|Shopping"]]).toEqual([200, 50, 300]);
  });

  it("cap exhausted: no points", () => {
    const [s] = rankCards({ amount: 1000, category: "Shopping", international: false }, [S], { "SAMPLE|S|Shopping": 500 });
    expect(legs(s)).toEqual([[1000, 0, 0, false]]);
    expect(s.net).toBe(0);
  });

  it("international purchase deducts markup and 18% GST on it", () => {
    // ₹80,000 on S: 4,000 pts capped at 500 → ₹125; markup 3.5% = 2,800, GST 504 → net 125 − 3,304 = −3,179.
    // T: 3,200 pts × 0.5 = 1,600; markup 2% = 1,600, GST 288 → net −288. T ranks first.
    const [t, s] = rankCards({ amount: 80000, category: "Shopping", international: true }, [S, T]);
    expect([t.label, t.value, t.markup, t.markupGst, t.net]).toEqual(["T", 1600, 1600, 288, -288]);
    expect([s.label, s.points, s.value, s.markup, s.markupGst, s.net]).toEqual(["S", 500, 125, 2800, 504, -3179]);
  });

  it("null forex markup counts as 0 and is flagged", () => {
    const [n] = groupProducts([row("N", "default", 1, 1, null, null)]);
    // ₹10,000 × 1/100 = 100 pts × ₹1 = ₹100, markup unknown → 0
    const [a] = rankCards({ amount: 10000, category: "Travel", international: true }, [n]);
    expect([a.forexPct, a.markup, a.markupGst, a.net, a.forexUnknown]).toEqual([null, 0, 0, 100, true]);
    expect(rankCards({ amount: 10000, category: "Travel", international: false }, [n])[0].forexUnknown).toBe(false);
  });

  it("a category with no rule earns nothing", () => {
    const [f] = rankCards({ amount: 5000, category: "Travel", international: false }, [F]);
    expect([f.points, f.net, f.unverified, f.legs[0].label]).toEqual([0, 0, true, "No earning rule"]);
  });

  it("a merchant rule beats the category rule", () => {
    // M: Shopping 2, "Merchant: amazon" 5 (pattern amazon). ₹1,000 on Amazon → 50 pts; on another shop → 20.
    const [m] = groupProducts([row("M", "Shopping", 2, 1, null, 2), row("M", "Merchant: amazon", 5, 1, null, 2, { merchantPattern: "amazon" })]);
    expect(rankCards({ amount: 1000, category: "Shopping", merchant: "Amazon", international: false }, [m])[0].points).toBe(50);
    expect(rankCards({ amount: 1000, category: "Shopping", merchant: "Croma", international: false }, [m])[0].points).toBe(20);
  });
});

describe("parseAmount", () => {
  it("reads common Indian formats", () => {
    expect(parseAmount("₹80,000 laptop on Amazon")).toBe(80000);
    expect(parseAmount("Rs 1,299.50 shoes")).toBe(1299.5);
    expect(parseAmount("1.2 lakh sofa")).toBe(120000);
    expect(parseAmount("80k phone")).toBe(80000);
    expect(parseAmount("a laptop")).toBeNull();
  });
});
