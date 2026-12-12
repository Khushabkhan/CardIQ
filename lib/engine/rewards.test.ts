import { describe, expect, it } from "vitest";
import { SAMPLE_STATEMENTS } from "@/lib/parser/fixtures/sample";
import {
  earnedValue, groupProducts, isUnverified, productUnverified, rewardEfficiency, ruleFor, withAdjusted,
  type RuleRow,
} from "./rewards";
import type { ReportTxn } from "./spend";

const row = (product: string, category: string, rate: number, pointValue: number, cap: number | null = null,
  verifiedOn: string | null = "2026-11-01", notes: string | null = null): RuleRow =>
  ({ issuer: "SAMPLE", product, category, rate, pointValue, cap, verifiedOn, notes, forexPct: 3.5 });

// A: 10 pts/₹100 on food (cap 1000), 2 default, 0 on fuel. D: 20 pts/₹100 on food (cap 500), 1 default.
// E: only a Fuel rule, no default.
const RULES = [
  row("A", "default", 2, 0.25), row("A", "Food & Dining", 10, 0.25, 1000), row("A", "Fuel", 0, 0.25),
  row("D", "default", 1, 0.25), row("D", "Food & Dining", 20, 0.25, 500),
  row("E", "Fuel", 5, 0.5),
];
const [A, D, E] = groupProducts(RULES);

let n = 0;
const tx = (date: string, amount: number, category: string | null, cardId = "c1", kind: ReportTxn["kind"] = "purchase"): ReportTxn =>
  ({ date, amount, kind, category, cardId, merchant: `M${n++}`, description: "x" });

describe("rules", () => {
  it("groups products and applies point-value overrides", () => {
    expect([A.key, D.key, E.key]).toEqual(["SAMPLE|A", "SAMPLE|D", "SAMPLE|E"]);
    expect(groupProducts(RULES, { "SAMPLE|A": 0.4 })[0].pointValue).toBe(0.4);
  });
  it("picks the category row, else default, else none", () => {
    expect(ruleFor(A, "Food & Dining")!.rate).toBe(10);
    expect(ruleFor(A, "Travel")!.category).toBe("default");
    expect(ruleFor(E, "Travel")).toBeNull();
  });
  it("flags unverified rules", () => {
    expect(isUnverified({ verifiedOn: null, notes: null })).toBe(true);
    expect(isUnverified({ verifiedOn: "2026-11-01", notes: "PLACEHOLDER - To Be Verified" })).toBe(true);
    expect(isUnverified({ verifiedOn: "2026-11-01", notes: "checked" })).toBe(false);
    expect(productUnverified(A)).toBe(false);
    expect(productUnverified(groupProducts([row("X", "default", 1, 1, null, null)])[0])).toBe(true);
  });
});

describe("points ledger", () => {
  it("adjusted is the unexplained remainder", () => {
    // 1000 + 200 − 100 − 0 = 1100; closing 1150 → adjusted +50
    expect(withAdjusted({ opening: 1000, earned: 200, redeemed: 100, expired: null, closing: 1150 }).adjusted).toBe(50);
  });
  it("sample statements chain with no adjustment", () => {
    expect(SAMPLE_STATEMENTS.map((s) => withAdjusted(s.rewards).adjusted)).toEqual([0, 0, 0]);
  });
});

describe("rewardEfficiency", () => {
  it("a cap is hit: overflow moves to the next best card", () => {
    // Food ₹4,000 in Oct. D first (20 × 0.25 = ₹5 per ₹100): 800 pts but cap 500 → 500 pts on ₹2,500 = ₹125.
    // Rest ₹1,500 on A (10/₹100): 150 pts × 0.25 = ₹37.50. Potential = ₹162.50.
    // Actual: card c1 is an A card: ₹4,000 × 10/100 = 400 pts (under cap 1000) = ₹100. Difference ₹62.50.
    const r = rewardEfficiency([tx("2026-10-05", 4000, "Food & Dining")], [A, D], { c1: A });
    const food = r.rows[0];
    expect(food.bestLegs.map((l) => [l.label, l.spend, l.points, l.value, l.capped]))
      .toEqual([["D", 2500, 500, 125, true], ["A", 1500, 150, 37.5, false]]);
    expect(food).toMatchObject({ spend: 4000, potentialPoints: 650, potentialValue: 162.5, bestCard: "D", bestRate: 20,
      actualValue: 100, difference: 62.5, actualCards: ["A"] });
    expect(food.potentialPct).toBeCloseTo(0.040625);
    expect(food.actualPct).toBeCloseTo(0.025);
    expect([r.potential, r.actualEstimate]).toEqual([162.5, 100]);
  });

  it("caps reset each month and are shared by categories on the same rule row", () => {
    // Oct food ₹3,000 on D: 600 pts → capped at 500 (₹2,500), ₹500 → A 50 pts.
    // Nov food ₹1,000 on D: fresh cap, 200 pts.
    const r = rewardEfficiency([tx("2026-10-01", 3000, "Food & Dining"), tx("2026-11-01", 1000, "Food & Dining")], [A, D], {});
    expect(r.rows[0].bestLegs.map((l) => [l.month, l.label, l.points])).toEqual([
      ["2026-10", "D", 500], ["2026-10", "A", 50], ["2026-11", "D", 200],
    ]);
    // (500 + 50 + 200) × 0.25 = ₹187.50
    expect(r.potential).toBe(187.5);
  });

  it("a category with no rule earns nothing; one with only a default uses the default", () => {
    // Owned E only: Groceries has no rule and no default → ₹0. Fuel ₹1,000 × 5/100 = 50 pts × 0.5 = ₹25.
    const r = rewardEfficiency([tx("2026-10-01", 1000, "Groceries"), tx("2026-10-02", 1000, "Fuel")], [E], { c1: E });
    const g = r.rows.find((x) => x.category === "Groceries")!;
    expect(g).toMatchObject({ potentialValue: 0, bestCard: null, bestRate: 0, actualValue: 0, difference: 0 });
    expect(g.bestLegs[0].label).toBe("No earning rule");
    expect(r.rows.find((x) => x.category === "Fuel")!.potentialValue).toBe(25);
    // Owning A as well: Groceries falls to A's default 2/₹100 → 20 pts = ₹5. A's Fuel rate is 0, so Fuel still on E.
    const r2 = rewardEfficiency([tx("2026-10-01", 1000, "Groceries"), tx("2026-10-02", 1000, "Fuel")], [A, E], {});
    expect(r2.rows.map((x) => [x.category, x.bestCard, x.potentialValue])).toEqual([["Fuel", "E", 25], ["Groceries", "A", 5]]);
  });

  it("nets refunds, ignores fees and payments, marks actual unknown for unlinked cards", () => {
    const r = rewardEfficiency([
      tx("2026-10-01", 2000, "Shopping"), tx("2026-10-03", -500, "Shopping", "c1", "refund"),
      tx("2026-10-04", 590, "Fees & Interest", "c1", "fee"), tx("2026-10-05", -9000, null, "c1", "payment"),
    ], [A], { c1: null });
    // Shopping net ₹1,500 on A default 2/₹100 = 30 pts = ₹7.50
    expect(r.rows.map((x) => [x.category, x.spend, x.potentialValue, x.actualValue])).toEqual([["Shopping", 1500, 7.5, null]]);
    expect(r.actualEstimate).toBeNull();
  });
});

describe("earnedValue", () => {
  it("values statement points at each card's point value", () => {
    // 312 × 0.25 = 78; 298 × 0.25 = 74.50 → 152.50
    expect(earnedValue([{ cardId: "c1", earned: 312 }, { cardId: "c1", earned: 298 }], () => 0.25)).toBe(152.5);
    expect(earnedValue([{ cardId: "c1", earned: 10 }], () => null)).toBeNull();
    expect(earnedValue([{ cardId: "c1", earned: 0 }], () => null)).toBe(0);
  });
});

describe("merchant rules and cap groups", () => {
  // H: default 1; Shopping 2; merchant rules amazon 5 and swiggy 5 sharing ONE 100-point cap; Fuel 0.
  const H = groupProducts([
    row("H", "default", 1, 1), row("H", "Shopping", 2, 1), row("H", "Fuel", 0, 1),
    { ...row("H", "Merchant: amazon", 5, 1, 100), merchantPattern: "amazon", capGroup: "h5" },
    { ...row("H", "Merchant: swiggy", 5, 1, 100), merchantPattern: "swiggy", capGroup: "h5" },
    { ...row("H", "Merchant: cult.fit", 5, 1, 100), merchantPattern: "cult.fit", capGroup: "h5" },
  ])[0];

  it("merchant beats category beats default; patterns ignore case and punctuation", () => {
    expect(ruleFor(H, "Shopping", "AMAZON PAY")!.rate).toBe(5);
    expect(ruleFor(H, "Shopping", "CROMA")!.rate).toBe(2);
    expect(ruleFor(H, "Travel", "IRCTC")!.category).toBe("default");
    expect(ruleFor(H, "Health", "CULT FIT")!.rate).toBe(5);
    expect(ruleFor(H, "Merchant: amazon", "CROMA")!.category).toBe("default"); // a "Merchant: x" value is only a label
  });

  it("a 0% category rule blocks the default rate", () => {
    const r = rewardEfficiency([tx("2026-10-01", 1000, "Fuel")], [H], {});
    expect(r.rows[0].potentialValue).toBe(0);
  });

  it("rules in one cap group share one cap; overflow falls to the card's category/default rate", () => {
    // Oct: Amazon ₹1,500 (Shopping) and Swiggy ₹1,000 (Food), both 5% in group h5 with a 100-point cap.
    // Amazon first (bigger): 75 pts. Swiggy: 25 pts left → ₹500 at 5% (cap reached), ₹500 at default 1 = 5 pts.
    // Total = 75 + 25 + 5 = 105 pts × ₹1 = ₹105.
    const t1 = { ...tx("2026-10-01", 1500, "Shopping"), merchant: "AMAZON" };
    const t2 = { ...tx("2026-10-02", 1000, "Food & Dining"), merchant: "SWIGGY" };
    const r = rewardEfficiency([t1, t2], [H], {});
    const food = r.rows.find((x) => x.category === "Food & Dining")!;
    expect(food.bestLegs.map((l) => [l.spend, l.rate, l.points, l.capped])).toEqual([[500, 5, 25, true], [500, 1, 5, false]]);
    expect(r.potential).toBe(105);
  });
});
