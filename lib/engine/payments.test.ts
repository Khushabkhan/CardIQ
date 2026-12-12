import { describe, expect, it } from "vitest";
import { SAMPLE_STATEMENTS } from "@/lib/parser/fixtures/sample";
import { daysBetween, paymentHistory, paymentMetrics, paymentStatus, type PayStatement } from "./payments";

const fromSample = (): PayStatement[] => SAMPLE_STATEMENTS.map((s, i) => ({
  id: `s${i + 1}`, cardId: "c1", statementDate: s.statementDate, dueDate: s.dueDate, totalDue: s.totalDue,
  minDue: s.minDue, creditLimit: s.creditLimit, finance: s.finance, txns: s.txns,
}));

describe("paymentHistory on the sample statements", () => {
  const h = paymentHistory(fromSample());

  it("month 1: paid in full on 18 Oct, before the 21 Oct due date", () => {
    expect(h[0]).toMatchObject({ known: true, paidDate: "2026-10-18", amountPaid: 14305.16, onTime: true, full: true,
      lateFee: 0, interest: 0 });
    // 14,305.16 / 2,50,000
    expect(h[0].utilisation).toBeCloseTo(0.05722064);
  });

  it("month 2: paid in full but late (25 Nov > 21 Nov), so late fee 500 + 90 GST and interest 412.35 next month", () => {
    expect(h[1]).toMatchObject({ known: true, paidDate: "2026-11-25", amountPaid: 14264.4, paidByDue: 0,
      onTime: false, full: true, lateFee: 590, interest: 412.35 });
    expect(paymentStatus(h[1], "2026-12-12").text).toBe("Paid late");
  });

  it("month 3: no following statement, so no outcome yet", () => {
    expect(h[2]).toMatchObject({ known: false, onTime: null, full: null, paidDate: null, amountPaid: 0 });
    expect(paymentStatus(h[2], "2026-12-12")).toEqual({ kind: "due", text: "Due in 9 days" });
    expect(paymentStatus(h[2], "2026-12-21").text).toBe("Due today");
    expect(paymentStatus(h[2], "2026-12-23").kind).toBe("overdue");
  });

  it("metrics: on time 1 of 2 known, full 2 of 2", () => {
    expect(paymentMetrics(h)).toEqual({ known: 2, total: 3, onTime: 1, full: 2, onTimeRate: 0.5, fullRate: 1 });
    expect(paymentMetrics([]).onTimeRate).toBeNull();
  });
});

describe("edge cases", () => {
  it("a following statement with no payment is 'Not paid'", () => {
    const [a] = paymentHistory([
      { id: "a", cardId: "c", statementDate: "2026-10-01", dueDate: "2026-10-21", totalDue: 1000, minDue: 50, creditLimit: null, finance: 0, txns: [] },
      { id: "b", cardId: "c", statementDate: "2026-11-01", dueDate: "2026-11-21", totalDue: 1000, minDue: 50, creditLimit: null, finance: 0, txns: [] },
    ]);
    expect(a).toMatchObject({ known: true, onTime: false, full: false, utilisation: null });
    expect(paymentStatus(a, "2026-12-01").text).toBe("Not paid");
  });
  it("counts days across months", () => {
    expect(daysBetween("2026-12-12", "2027-01-02")).toBe(21);
  });
});
