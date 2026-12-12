import { describe, expect, it } from "vitest";
import { categoryShares, prevMonth, spendByMonth, topMerchants, type ReportTxn } from "./spend";
import { findRecurring } from "./recurring";
import { cardCosts, classifyFee } from "./costs";
import { splitRecurring } from "./recurring-split";
import { fillTemplate, isSafeTemplate, noExtraSentences, samePlaceholders, templateFor } from "./narrative";
import { buildFacts, monthLabel, monthShort } from "./facts";
import { normaliseMerchant } from "./merchant";
import { SAMPLE_STATEMENTS } from "@/lib/parser/fixtures/sample";

const tx = (date: string, amount: number, merchant: string, o: Partial<ReportTxn> = {}): ReportTxn =>
  ({ date, amount, merchant, kind: "purchase", category: "Other", cardId: "A", description: merchant, ...o });

describe("spendByMonth", () => {
  const txns = [
    tx("2026-01-05", 1000, "M1", { cardId: "A" }),
    tx("2026-01-20", 500.5, "M2", { cardId: "B" }),
    tx("2026-02-03", 2000, "M1", { cardId: "A" }),
    tx("2026-02-04", -300, "M1", { kind: "refund" }),
    tx("2026-02-10", -5000, "PAYMENT", { kind: "payment" }),
    tx("2026-02-11", 99, "FEE", { kind: "fee" }),
    tx("2026-04-01", 100, "M1"),
  ];
  const rows = spendByMonth(txns);

  it("nets refunds, excludes payments and fees, splits by card", () => {
    // Jan: 1000 + 500.50 = 1500.50 ; Feb: 2000 − 300 = 1700 ; Apr: 100
    expect(rows.map((r) => [r.month, r.total, r.refunds])).toEqual([
      ["2026-01", 1500.5, 0], ["2026-02", 1700, -300], ["2026-04", 100, 0],
    ]);
    expect(rows[0].byCard).toEqual({ A: 1000, B: 500.5 });
  });

  it("month-over-month change vs previous calendar month only", () => {
    // Feb vs Jan: (1700 − 1500.50) / 1500.50 = 0.132955…
    expect(rows[1].change).toBeCloseTo(199.5 / 1500.5, 10);
    expect(rows[0].change).toBeNull(); // no December
    expect(rows[2].change).toBeNull(); // March missing → no comparison
  });

  it("prevMonth wraps the year", () => {
    expect(prevMonth("2026-01")).toBe("2025-12");
    expect(prevMonth("2026-10")).toBe("2026-09");
  });

  it("sample statements: Sep 14,235.85 → Oct 14,264.40 → Nov 10,083.50", () => {
    const all = SAMPLE_STATEMENTS.flatMap((s) => s.txns).map((t) => tx(t.date, t.amount, "x", { kind: t.kind }));
    const r = spendByMonth(all);
    expect(r.map((x) => x.total)).toEqual([14235.85, 14264.4, 10083.5]);
    expect(r[2].change).toBeCloseTo(-4180.9 / 14264.4, 10); // −29.31%
  });
});

describe("categoryShares and topMerchants", () => {
  const txns = [
    tx("2026-01-01", 600, "AMAZON", { category: "Shopping" }),
    tx("2026-01-02", -100, "AMAZON", { kind: "refund", category: "Shopping" }),
    tx("2026-01-03", 300, "SWIGGY", { category: "Food & Dining" }),
    tx("2026-01-04", 200, "ZOMATO", { category: "Food & Dining" }),
    tx("2026-01-05", 400, "SHELL", { category: null }),
    tx("2026-01-06", 50, "FEE", { kind: "fee", category: "Fees & Interest" }),
  ];

  it("shares of net spend (total 1,400)", () => {
    expect(categoryShares(txns)).toEqual([
      { category: "Food & Dining", amount: 500, share: 500 / 1400 },
      { category: "Shopping", amount: 500, share: 500 / 1400 },
      { category: "Uncategorised", amount: 400, share: 400 / 1400 },
    ]);
  });

  it("top merchants net refunds and count purchases", () => {
    expect(topMerchants(txns, 2)).toEqual([
      { merchant: "AMAZON", amount: 500, count: 1 },
      { merchant: "SHELL", amount: 400, count: 1 },
    ]);
  });
});

describe("findRecurring", () => {
  it("±10% of the median over 3+ consecutive months", () => {
    const txns = [
      // A: 100, 105, 95 → median 100, all within 10% → recurring, yearly 1,200
      tx("2026-01-10", 100, "A"), tx("2026-02-10", 105, "A"), tx("2026-03-10", 95, "A"),
      // B: 100, 120, 100 → 120 is 20% off the median 100 → not recurring
      tx("2026-01-10", 100, "B"), tx("2026-02-10", 120, "B"), tx("2026-03-10", 100, "B"),
      // C: Jan, Feb, Apr → gap breaks the run
      tx("2026-01-10", 50, "C"), tx("2026-02-10", 50, "C"), tx("2026-04-10", 50, "C"),
      // D: two charges in Feb sum to 200 → off the median → only 2-month runs → not recurring
      tx("2026-01-10", 100, "D"), tx("2026-02-10", 100, "D"), tx("2026-02-20", 100, "D"), tx("2026-03-10", 100, "D"),
      // E: refunds are ignored; 4 months of 500
      ...["01", "02", "03", "04"].map((m) => tx(`2026-${m}-01`, 500, "E")),
      tx("2026-02-05", -500, "E", { kind: "refund" }),
    ];
    expect(findRecurring(txns)).toEqual([
      { merchant: "E", category: "Other", typical: 500, months: ["2026-01", "2026-02", "2026-03", "2026-04"], yearly: 6000 },
      { merchant: "A", category: "Other", typical: 100, months: ["2026-01", "2026-02", "2026-03"], yearly: 1200 },
    ]);
  });

  it("year boundary counts as consecutive", () => {
    const txns = [tx("2025-11-01", 10, "X"), tx("2025-12-01", 10, "X"), tx("2026-01-01", 10, "X")];
    expect(findRecurring(txns)[0].months).toEqual(["2025-11", "2025-12", "2026-01"]);
  });

  it("sample statements: Netflix 649, Swiggy 486, Spotify 119", () => {
    const all = SAMPLE_STATEMENTS.flatMap((s) => s.txns)
      .map((t) => tx(t.date, t.amount, normaliseMerchant(t.description, t.kind), { kind: t.kind }));
    // Swiggy 486, 512, 455: median 486; 512 is +5.3%, 455 is −6.4% → recurring
    expect(findRecurring(all).map((r) => [r.merchant, r.typical, r.yearly])).toEqual([
      ["NETFLIX", 649, 7788], ["SWIGGY", 486, 5832], ["SPOTIFY", 119, 1428],
    ]);
  });
});

describe("cardCosts", () => {
  it("classifies fees", () => {
    expect(classifyFee("FOREX MARKUP FEE 3.5%")).toBe("forexMarkup");
    expect(classifyFee("IGST 18% ON FOREX MARKUP")).toBe("forexGst");
    expect(classifyFee("CROSS CURRENCY MARKUP")).toBe("forexMarkup");
    expect(classifyFee("LATE PAYMENT FEE")).toBe("fees");
    expect(classifyFee("IGST 18% ON LATE PAYMENT FEE")).toBe("feesGst");
    expect(classifyFee("IGST 18% ON FINANCE CHARGES")).toBe("interestGst");
    expect(classifyFee("CGST ON INTEREST")).toBe("interestGst");
    expect(classifyFee("ANNUAL FEE")).toBe("fees");
  });

  it("sample statements: every line, per month and total", () => {
    const s = SAMPLE_STATEMENTS;
    const r = cardCosts(s.flatMap((x) => x.txns), s.map((x) => ({ statementDate: x.statementDate, finance: x.finance })));
    const z = { fees: 0, feesGst: 0, interest: 0, interestGst: 0, forexMarkup: 0, forexGst: 0 };
    expect(r.months).toEqual([
      // Sep (txn date): forex markup 58.74 + GST on it 10.57 = 69.31
      { ...z, month: "2026-09", forexMarkup: 58.74, forexGst: 10.57, total: 69.31 },
      // Nov (txn date): late fee 500 + GST on it 90 = 590
      { ...z, month: "2026-11", fees: 500, feesGst: 90, total: 590 },
      // Dec (statement date 2026-12-01): finance charges 412.35 + GST on them 74.22 = 486.57
      { ...z, month: "2026-12", interest: 412.35, interestGst: 74.22, total: 486.57 },
    ]);
    // 500 + 90 + 412.35 + 74.22 + 58.74 + 10.57 = 1145.88
    expect(r.total).toEqual({
      month: "total", fees: 500, feesGst: 90, interest: 412.35, interestGst: 74.22,
      forexMarkup: 58.74, forexGst: 10.57, total: 1145.88,
    });
  });
});

describe("splitRecurring", () => {
  it("subscriptions vs regular habits by category", () => {
    const r = (merchant: string, category: string | null) => ({ merchant, category, typical: 1, months: [], yearly: 12 });
    expect(splitRecurring([r("NETFLIX", "Subscriptions"), r("SWIGGY", "Food & Dining"), r("X", null)])).toEqual({
      subscriptions: [r("NETFLIX", "Subscriptions")],
      habits: [r("SWIGGY", "Food & Dining"), r("X", null)],
    });
  });
});

describe("narrative", () => {
  const facts = buildFacts({
    month: { month: "2026-11", total: 10083.5, refunds: -1299, byCard: {}, change: -4180.9 / 14264.4 },
    shares: [{ category: "Shopping", share: 0.25 }],
    recurring: [{ merchant: "NETFLIX", category: null, typical: 649, months: [], yearly: 7788 },
                { merchant: "SPOTIFY", category: null, typical: 119, months: [], yearly: 1428 }],
    costs: { month: "2026-11", fees: 500, feesGst: 90, interest: 0, interestGst: 0, forexMarkup: 0, forexGst: 0, total: 590 },
    cardCount: 1,
  });

  it("builds facts from numbers", () => {
    expect(facts).toMatchObject({
      month: "November 2026", spend: "₹10,083.50", change: "a decrease of 29.3%", prevMonth: "October 2026",
      topCategoryShare: "25.0%", refunds: "₹1,299.00", costs: "₹590.00",
      recurringCount: "2", recurringYearly: "₹9,216.00", cards: "1 card",
    });
    expect(monthLabel("2026-01")).toBe("January 2026");
    expect(monthShort("2026-11")).toBe("Nov ’26");
  });

  it("template summary contains only inserted figures", () => {
    expect(fillTemplate(templateFor(facts), facts)).toBe(
      "In November 2026 you spent ₹10,083.50 across 1 card. That is a decrease of 29.3% compared with October 2026. " +
      "Your largest category was Shopping at 25.0% of spending. Refunds of ₹1,299.00 are already netted. " +
      "Fees, interest and forex charges came to ₹590.00. You have 2 recurring charges, about ₹9,216.00 a year.");
    expect(isSafeTemplate(templateFor(facts), facts)).toBe(true);
  });

  it("omits sentences without data", () => {
    const f = { ...facts, change: "", refunds: "", costs: "", recurringCount: "" };
    expect(templateFor(f)).not.toMatch(/change|refunds|costs|recurring/);
  });

  it("rejects AI rewording that adds figures, directions or unknown placeholders", () => {
    expect(isSafeTemplate("{month}: you spent {spend}; {change} on {prevMonth}.", facts)).toBe(true);
    expect(isSafeTemplate("You spent {spend}, about 10000 rupees.", facts)).toBe(false);
    expect(isSafeTemplate("You spent {spend}, ₹ well used.", facts)).toBe(false);
    expect(isSafeTemplate("You spent {spend}, twice last month.", facts)).toBe(false);
    expect(isSafeTemplate("Spending went up to {spend}.", facts)).toBe(false);
    expect(isSafeTemplate("You spent {spend} and {savings}.", facts)).toBe(false);
    expect(isSafeTemplate("A quiet month.", facts)).toBe(false); // must include {spend}
    expect(isSafeTemplate("You spent {spend}. {refunds}", { ...facts, refunds: "" })).toBe(false); // empty fact
  });
});

describe("samePlaceholders", () => {
  it("rejects rewording that drops or adds a figure", () => {
    expect(samePlaceholders("{a} and {b}", "{b}, then {a}")).toBe(true);
    expect(samePlaceholders("{a} and {b}", "{a} changed")).toBe(false);
    expect(samePlaceholders("{a}", "{a} {a}")).toBe(false);
  });
});

describe("narrative guards", () => {
  it("rejects added filler sentences", () => {
    const t = "In {month} you spent {spend}. Top was {topCategory}.";
    expect(noExtraSentences(t, "{month}: {spend} spent, mostly {topCategory}.")).toBe(true);
    expect(noExtraSentences(t, "In {month} you spent {spend}. Top was {topCategory}. This gives a clear overview.")).toBe(false);
  });

  it("never names Uncategorised as the top category", () => {
    const f = buildFacts({
      month: { month: "2026-10", total: 100, refunds: 0, byCard: {}, change: null },
      shares: [{ category: "Uncategorised", share: 0.7 }, { category: "Shopping", share: 0.3 }],
      recurring: [], cardCount: 1,
    });
    expect([f.topCategory, f.topCategoryShare]).toEqual(["Shopping", "30.0%"]);
    const none = buildFacts({ month: { month: "2026-10", total: 100, refunds: 0, byCard: {}, change: null },
      shares: [{ category: "Uncategorised", share: 1 }], recurring: [], cardCount: 1 });
    expect(none.topCategory).toBe("");
  });
});

describe("fillTemplate", () => {
  it("does not double the article before a fact that starts with one", () => {
    expect(fillTemplate("This is a {change} from {prev}.", { change: "a decrease of 29.3%", prev: "October" }))
      .toBe("This is a decrease of 29.3% from October.");
  });
});
