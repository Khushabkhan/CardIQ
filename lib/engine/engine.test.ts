import { describe, expect, it } from "vitest";
import { normaliseMerchant } from "./merchant";
import { resolveCategory, ruleCategory } from "./categories";
import { filterTxns, monthsOf, netBy, summarise, type LedgerTxn } from "./ledger";

describe("normaliseMerchant", () => {
  it.each([
    ["SWIGGY BANGALORE IN", "SWIGGY"],
    ["SWIGGY INSTAMART BANGALORE", "SWIGGY INSTAMART"],
    ["AMAZON PAY INDIA PVT LTD", "AMAZON PAY"],
    ["REFUND AMAZON PAY INDIA PVT LTD", "AMAZON PAY"],
    ["NETFLIX.COM MUMBAI", "NETFLIX"],
    ["UBER INDIA SYSTEMS", "UBER"],
    ["GITHUB INC SAN FRANCISCO USD 20.00", "GITHUB"],
    ["POS 4521 ZOMATO*ORDER 99812 GURGAON", "ZOMATO ORDER"],
    ["12345", "UNKNOWN"],
  ])("%s → %s", (input, out) => expect(normaliseMerchant(input)).toBe(out));

  it("refund and purchase map to the same merchant", () => {
    expect(normaliseMerchant("REFUND AMAZON PAY INDIA PVT LTD", "refund"))
      .toBe(normaliseMerchant("AMAZON PAY INDIA PVT LTD", "purchase"));
  });

  it("payments collapse to PAYMENT", () => {
    expect(normaliseMerchant("PAYMENT RECEIVED - THANK YOU", "payment")).toBe("PAYMENT");
  });
});

describe("categories", () => {
  it("rules: fees, subscriptions, specific before general", () => {
    expect(ruleCategory("fee", "FOREX MARKUP FEE")).toBe("Fees & Interest");
    expect(ruleCategory("interest", "ANYTHING")).toBe("Fees & Interest");
    expect(ruleCategory("purchase", "NETFLIX")).toBe("Subscriptions");
    expect(ruleCategory("purchase", "SWIGGY INSTAMART")).toBe("Groceries");
    expect(ruleCategory("purchase", "SWIGGY")).toBe("Food & Dining");
    expect(ruleCategory("purchase", "AMAZON PAY")).toBeNull();
  });

  it("precedence: override > rule > ai > fallback; payments uncategorised", () => {
    const base = { kind: "purchase" as const, merchant: "NETFLIX" };
    expect(resolveCategory({ ...base, override: "Entertainment", ai: "Other" }))
      .toEqual({ category: "Entertainment", source: "override" });
    expect(resolveCategory({ ...base, ai: "Shopping" }))
      .toEqual({ category: "Subscriptions", source: "rule" });
    expect(resolveCategory({ kind: "purchase", merchant: "AMAZON PAY", ai: "Shopping" }))
      .toEqual({ category: "Shopping", source: "ai" });
    expect(resolveCategory({ kind: "purchase", merchant: "AMAZON PAY", ai: null }))
      .toEqual({ category: "Other", source: "fallback" });
    expect(resolveCategory({ kind: "payment", merchant: "PAYMENT", override: "Shopping" }))
      .toEqual({ category: null, source: null });
  });

  it("override beats a fee rule too", () => {
    expect(resolveCategory({ kind: "fee", merchant: "X", override: "Travel" }).category).toBe("Travel");
  });
});

const t = (id: string, date: string, amount: number, kind: LedgerTxn["kind"], merchant: string, category: string | null, cardId = "c1"): LedgerTxn =>
  ({ id, date, amount, kind, merchant, category, cardId });

const TX: LedgerTxn[] = [
  t("1", "2026-10-05", 1299, "purchase", "AMAZON PAY", "Shopping"),
  t("2", "2026-10-08", 5849, "purchase", "AMAZON PAY", "Shopping"),
  t("3", "2026-10-11", -1299, "refund", "AMAZON PAY", "Shopping"),
  t("4", "2026-10-12", 289.3, "purchase", "UBER", "Travel", "c2"),
  t("5", "2026-10-18", -14305.16, "payment", "PAYMENT", null),
  t("6", "2026-11-26", 500, "fee", "LATE PAYMENT FEE", "Fees & Interest"),
  t("7", "2026-11-26", 90, "fee", "IGST", "Fees & Interest"),
  t("8", "2026-11-03", 0.1, "purchase", "X", null),
  t("9", "2026-11-03", 0.2, "purchase", "X", null),
];

describe("refund netting", () => {
  it("summarise: refunds reduce spend; payments and fees separate", () => {
    // purchases 1299 + 5849 + 289.30 + 0.10 + 0.20 = 7437.60; refunds -1299; net 6138.60
    expect(summarise(TX)).toEqual({
      purchases: 7437.6, refunds: -1299, netSpend: 6138.6,
      feesAndInterest: 590, payments: -14305.16,
    });
  });

  it("netBy category and merchant", () => {
    const cat = netBy(TX, "category");
    expect(cat.get("Shopping")).toBe(5849); // 1299 + 5849 − 1299
    expect(cat.get("Fees & Interest")).toBe(590);
    expect(cat.get("Uncategorised")).toBe(0.3); // no float drift
    expect(cat.has("PAYMENT")).toBe(false);
    expect(netBy(TX, "merchant").get("AMAZON PAY")).toBe(5849);
  });
});

describe("filters", () => {
  it("by card, month, category, search and uncategorised", () => {
    expect(filterTxns(TX, { card: "c2" }).map((x) => x.id)).toEqual(["4"]);
    expect(filterTxns(TX, { month: "2026-11" }).map((x) => x.id)).toEqual(["6", "7", "8", "9"]);
    expect(filterTxns(TX, { category: "Shopping", q: "amazon" })).toHaveLength(3);
    expect(filterTxns(TX, { category: "Uncategorised" }).map((x) => x.id)).toEqual(["8", "9"]) // payments are never "uncategorised";
    expect(monthsOf(TX)).toEqual(["2026-11", "2026-10"]);
  });
});
