import { monthOf, paise, rupees, type ReportTxn } from "./spend";

export const COST_LINES = [
  ["fees", "Fees (late payment, annual, etc.)"],
  ["feesGst", "GST on fees"],
  ["interest", "Interest (finance charges)"],
  ["interestGst", "GST on interest"],
  ["forexMarkup", "Forex markup"],
  ["forexGst", "GST on forex markup"],
] as const;
export type CostBucket = (typeof COST_LINES)[number][0];
export type CostRow = Record<CostBucket, number> & { month: string; total: number };

const empty = (): Record<CostBucket, number> =>
  ({ fees: 0, feesGst: 0, interest: 0, interestGst: 0, forexMarkup: 0, forexGst: 0 });

/** Which cost line a fee transaction belongs to, from its description. */
export function classifyFee(description: string): Exclude<CostBucket, "interest"> {
  const d = description.toUpperCase();
  const gst = /\b(GST|IGST|CGST|SGST)\b/.test(d);
  if (/FOREX|MARKUP|CROSS[\s-]?CURRENCY|\bDCC\b/.test(d)) return gst ? "forexGst" : "forexMarkup";
  if (gst && /FINANCE|INTEREST/.test(d)) return "interestGst";
  return gst ? "feesGst" : "fees";
}

/**
 * Cost of using the cards per month.
 * Fee and interest transactions are grouped by their transaction date (like spend).
 * Statement finance charges have no transaction date, so they are grouped by statement date.
 */
export function cardCosts(
  txns: Pick<ReportTxn, "date" | "amount" | "kind" | "description">[],
  statements: { statementDate: string; finance: number }[],
): { months: CostRow[]; total: CostRow } {
  const acc = new Map<string, Record<CostBucket, number>>();
  const add = (month: string, b: CostBucket, amount: number) => {
    const r = acc.get(month) ?? empty();
    r[b] += paise(amount);
    acc.set(month, r);
  };
  for (const t of txns) {
    if (t.kind === "fee") add(monthOf(t.date), classifyFee(t.description), t.amount);
    if (t.kind === "interest") add(monthOf(t.date), "interest", t.amount);
  }
  for (const s of statements) if (s.finance) add(monthOf(s.statementDate), "interest", s.finance);

  const toRow = (month: string, r: Record<CostBucket, number>): CostRow => {
    const row = { month, total: 0 } as CostRow;
    let total = 0;
    for (const [k] of COST_LINES) {
      row[k] = rupees(r[k]);
      total += r[k];
    }
    row.total = rupees(total);
    return row;
  };
  const months = [...acc.keys()].sort().map((m) => toRow(m, acc.get(m)!));
  const sum = empty();
  for (const r of acc.values()) for (const [k] of COST_LINES) sum[k] += r[k];
  return { months, total: toRow("total", sum) };
}
