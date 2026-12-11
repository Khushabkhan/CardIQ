import type { TxnKind } from "./categories";

export type LedgerTxn = {
  id: string; date: string; amount: number; kind: TxnKind;
  merchant: string; category: string | null; cardId: string;
};

const paise = (n: number) => Math.round(n * 100);
const rupees = (p: number) => p / 100;

/**
 * Totals where refunds net against spend.
 * netSpend = purchases + refunds (refunds are negative). Fees/interest and payments are separate.
 */
export function summarise(txns: Pick<LedgerTxn, "amount" | "kind">[]) {
  const sum = (k: TxnKind[]) =>
    rupees(txns.filter((t) => k.includes(t.kind)).reduce((a, t) => a + paise(t.amount), 0));
  const purchases = sum(["purchase"]);
  const refunds = sum(["refund"]);
  return {
    purchases,
    refunds,
    netSpend: rupees(paise(purchases) + paise(refunds)),
    feesAndInterest: sum(["fee", "interest"]),
    payments: sum(["payment"]),
  };
}

/** Net amount per key (category or merchant), refunds netted, payments excluded. */
export function netBy(txns: LedgerTxn[], key: "category" | "merchant") {
  const out = new Map<string, number>();
  for (const t of txns) {
    if (t.kind === "payment") continue;
    const k = t[key] ?? "Uncategorised";
    out.set(k, (out.get(k) ?? 0) + paise(t.amount));
  }
  return new Map([...out].map(([k, p]) => [k, rupees(p)]));
}

export type LedgerFilter = { card?: string; month?: string; category?: string; q?: string };

/** month is "YYYY-MM"; q matches merchant (case-insensitive). */
export function filterTxns<T extends LedgerTxn>(txns: T[], f: LedgerFilter): T[] {
  const q = f.q?.trim().toUpperCase();
  return txns.filter(
    (t) =>
      (!f.card || t.cardId === f.card) &&
      (!f.month || t.date.startsWith(f.month)) &&
      (!f.category || (f.category === "Uncategorised" ? !t.category && t.kind !== "payment" : t.category === f.category)) &&
      (!q || t.merchant.toUpperCase().includes(q)),
  );
}

export const monthsOf = (txns: Pick<LedgerTxn, "date">[]) =>
  [...new Set(txns.map((t) => t.date.slice(0, 7)))].sort().reverse();
