import { monthOf, paise, rupees, type ReportTxn } from "./spend";

export type CostBucket = "fees" | "interest" | "forexMarkup" | "forexGst";
export type CostRow = Record<CostBucket, number> & { month: string; total: number };

/** Splits fee rows: forex markup, GST on forex markup, everything else (late fees, their GST…). */
export function classifyFee(description: string): Exclude<CostBucket, "interest"> {
  const d = description.toUpperCase();
  const forex = /FOREX|MARKUP|CROSS[\s-]?CURRENCY|\bDCC\b/.test(d);
  const gst = /\b(GST|IGST|CGST|SGST)\b/.test(d);
  if (forex) return gst ? "forexGst" : "forexMarkup";
  return "fees";
}

/**
 * Cost of using the cards per month. Fee and interest transactions use their own date;
 * statement finance charges are counted in the month of the statement date.
 */
export function cardCosts(
  txns: Pick<ReportTxn, "date" | "amount" | "kind" | "description">[],
  statements: { statementDate: string; finance: number }[],
): { months: CostRow[]; total: CostRow } {
  const acc = new Map<string, Record<CostBucket, number>>();
  const add = (month: string, b: CostBucket, amount: number) => {
    const r = acc.get(month) ?? { fees: 0, interest: 0, forexMarkup: 0, forexGst: 0 };
    r[b] += paise(amount);
    acc.set(month, r);
  };
  for (const t of txns) {
    if (t.kind === "fee") add(monthOf(t.date), classifyFee(t.description), t.amount);
    if (t.kind === "interest") add(monthOf(t.date), "interest", t.amount);
  }
  for (const s of statements) if (s.finance) add(monthOf(s.statementDate), "interest", s.finance);

  const toRow = (month: string, r: Record<CostBucket, number>): CostRow => ({
    month,
    fees: rupees(r.fees), interest: rupees(r.interest),
    forexMarkup: rupees(r.forexMarkup), forexGst: rupees(r.forexGst),
    total: rupees(r.fees + r.interest + r.forexMarkup + r.forexGst),
  });
  const months = [...acc.keys()].sort().map((m) => toRow(m, acc.get(m)!));
  const sum = { fees: 0, interest: 0, forexMarkup: 0, forexGst: 0 };
  for (const r of acc.values()) for (const k of Object.keys(sum) as CostBucket[]) sum[k] += r[k];
  return { months, total: toRow("total", sum) };
}
