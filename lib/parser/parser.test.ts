import { describe, expect, it } from "vitest";
import { parser } from "./index";
import { reconcile } from "./reconcile";
import { statementSchema } from "./schema";
import { SAMPLE_STATEMENTS as S } from "./fixtures/sample";

const file = new File(["x"], "statement.pdf");

describe("reconcile", () => {
  it("passes when opening + txns + finance == totalDue (hand-calculated)", () => {
    // 1000 + (250.10 - 50.05) + 12.34 = 1212.39
    const r = reconcile({
      opening: 1000, finance: 12.34, totalDue: 1212.39,
      txns: [{ date: "2026-01-01", description: "a", amount: 250.1, kind: "purchase" },
             { date: "2026-01-02", description: "b", amount: -50.05, kind: "refund" }],
    });
    expect(r).toEqual({ ok: true, calc: 1212.39, stated: 1212.39 });
  });

  it("fails on a 1 paisa difference and avoids float drift", () => {
    const txns = [0.1, 0.2].map((amount) => ({ date: "2026-01-01", description: "x", amount, kind: "purchase" as const }));
    expect(reconcile({ opening: 0, finance: 0, totalDue: 0.3, txns }).ok).toBe(true);
    expect(reconcile({ opening: 0, finance: 0, totalDue: 0.31, txns })).toEqual({ ok: false, calc: 0.3, stated: 0.31 });
  });

  it.each(S.map((s, i) => [i + 1, s] as const))("sample month %i reconciles", (_, s) => {
    expect(reconcile(s).ok).toBe(true);
  });
});

describe("sample fixtures", () => {
  it("are valid statements for one SAMPLE card", () => {
    for (const s of S) {
      expect(statementSchema.parse(s)).toBeTruthy();
      expect([s.issuer, s.last4, s.source]).toEqual(["SAMPLE", "1234", "sample"]);
    }
  });

  it("chain balances and rewards month to month", () => {
    for (let i = 1; i < S.length; i++) {
      expect(S[i].opening).toBe(S[i - 1].totalDue);
      expect(S[i].rewards.opening).toBe(S[i - 1].rewards.closing);
    }
    for (const { rewards: r } of S) {
      expect(r.opening + r.earned - r.redeemed - (r.expired ?? 0)).toBe(r.closing);
    }
    expect(S.filter((s) => s.rewards.expiringSoon !== null)).toHaveLength(1);
  });

  it("have Netflix and Spotify every month at the same amount", () => {
    for (const name of ["NETFLIX", "SPOTIFY"]) {
      const amounts = S.map((s) => s.txns.filter((t) => t.description.includes(name)).map((t) => t.amount));
      expect(amounts.every((a) => a.length === 1 && a[0] === amounts[0][0])).toBe(true);
    }
  });

  it("have one Amazon refund across the set", () => {
    const refunds = S.flatMap((s) => s.txns).filter((t) => t.kind === "refund");
    expect(refunds).toHaveLength(1);
    expect(refunds[0].description).toContain("AMAZON");
  });

  it("have one USD spend with 3.5% markup and 18% GST on the markup", () => {
    const all = S.flatMap((s) => s.txns);
    const usd = all.filter((t) => t.currency === "USD");
    expect(usd).toHaveLength(1);
    const markup = all.find((t) => t.description.startsWith("FOREX MARKUP"))!.amount;
    const gst = all.find((t) => t.description.includes("ON FOREX MARKUP"))!.amount;
    expect(markup).toBe(58.74); // 1678.40 × 3.5% = 58.744
    expect(gst).toBe(10.57); // 58.74 × 18% = 10.5732
  });

  it("payments: month 1 on time in full, month 2 late in full, month 3 unpaid", () => {
    const payIn = (i: number) => S[i].txns.find((t) => t.kind === "payment")!;
    expect(-payIn(1).amount).toBe(S[0].totalDue);
    expect(payIn(1).date <= S[0].dueDate).toBe(true);
    expect(-payIn(2).amount).toBe(S[1].totalDue);
    expect(payIn(2).date > S[1].dueDate).toBe(true);
  });
});

describe("parser (mock)", () => {
  it("returns months 1, 2, 3 in turn, as independent copies", async () => {
    const got = [await parser.parse(file), await parser.parse(file), await parser.parse(file)];
    expect(got.map((s) => s.statementDate)).toEqual(S.map((s) => s.statementDate));
    got[0].txns.length = 0;
    expect(S[0].txns.length).toBeGreaterThan(0);
  });
});
