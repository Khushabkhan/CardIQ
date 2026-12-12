import { paise, rupees } from "./spend";
import type { TxnKind } from "./categories";

export type PayStatement = {
  id: string; cardId: string; statementDate: string; dueDate: string;
  totalDue: number; minDue: number; creditLimit: number | null; finance: number;
  txns: { date: string; amount: number; kind: TxnKind; description: string }[];
};
export type Outcome = {
  statementId: string; cardId: string; statementDate: string; dueDate: string;
  totalDue: number; minDue: number; utilisation: number | null;
  known: boolean;               // false until the following statement (with its payment rows) is saved
  paidDate: string | null; amountPaid: number; paidByDue: number;
  onTime: boolean | null; full: boolean | null;
  lateFee: number; interest: number;   // charged on the following statement
};

const sum = (xs: number[]) => rupees(xs.reduce((a, x) => a + paise(x), 0));

/** Days from `from` to `to` (YYYY-MM-DD); negative if `to` is earlier. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/**
 * Outcome of each statement, from the payment rows on the NEXT statement of the same card.
 * On time = at least the minimum due paid by the due date. Full = total paid ≥ total due.
 */
export function paymentHistory(statements: PayStatement[]): Outcome[] {
  const sorted = [...statements].sort((a, b) => a.cardId.localeCompare(b.cardId) || a.statementDate.localeCompare(b.statementDate));
  return sorted.map((s, i) => {
    const next = sorted[i + 1]?.cardId === s.cardId ? sorted[i + 1] : null;
    const pays = (next?.txns ?? []).filter((t) => t.kind === "payment" && t.date > s.statementDate);
    const amountPaid = sum(pays.map((t) => -t.amount));
    const paidByDue = sum(pays.filter((t) => t.date <= s.dueDate).map((t) => -t.amount));
    return {
      statementId: s.id, cardId: s.cardId, statementDate: s.statementDate, dueDate: s.dueDate,
      totalDue: s.totalDue, minDue: s.minDue,
      utilisation: s.creditLimit ? s.totalDue / s.creditLimit : null,
      known: !!next,
      paidDate: pays.length ? pays.map((t) => t.date).sort().at(-1)! : null,
      amountPaid, paidByDue,
      onTime: next ? paise(paidByDue) >= paise(s.minDue) : null,
      full: next ? paise(amountPaid) >= paise(s.totalDue) : null,
      lateFee: next ? sum(next.txns.filter((t) => t.kind === "fee" && /LATE/i.test(t.description)).map((t) => t.amount)) : 0,
      interest: next ? sum([next.finance, ...next.txns.filter((t) => t.kind === "interest").map((t) => t.amount)]) : 0,
    };
  });
}

export type Status = { kind: "on-time" | "late" | "unpaid" | "due" | "overdue"; text: string };

/** Status of a statement as of `today` (the real current date, passed in). */
export function paymentStatus(o: Outcome, today: string): Status {
  if (o.known) {
    if (o.onTime) return { kind: "on-time", text: o.full ? "Paid on time, in full" : "Paid on time (not in full)" };
    return o.amountPaid > 0 ? { kind: "late", text: "Paid late" } : { kind: "unpaid", text: "Not paid" };
  }
  const d = daysBetween(today, o.dueDate);
  if (d > 0) return { kind: "due", text: `Due in ${d} day${d === 1 ? "" : "s"}` };
  if (d === 0) return { kind: "due", text: "Due today" };
  return { kind: "overdue", text: `Not yet paid: due ${-d} day${d === -1 ? "" : "s"} ago (upload the next statement to confirm)` };
}

/** Rates over statements with a known outcome. Null when there are none. */
export function paymentMetrics(outcomes: Outcome[]) {
  const known = outcomes.filter((o) => o.known);
  const n = known.length;
  return {
    known: n, total: outcomes.length,
    onTime: known.filter((o) => o.onTime).length, full: known.filter((o) => o.full).length,
    onTimeRate: n ? known.filter((o) => o.onTime).length / n : null,
    fullRate: n ? known.filter((o) => o.full).length / n : null,
  };
}
