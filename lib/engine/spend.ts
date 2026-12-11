import type { TxnKind } from "./categories";

export type ReportTxn = {
  date: string; amount: number; kind: TxnKind; merchant: string;
  category: string | null; cardId: string; description: string;
};

export const paise = (n: number) => Math.round(n * 100);
export const rupees = (p: number) => p / 100;
export const monthOf = (date: string) => date.slice(0, 7);
export const isSpend = (k: TxnKind) => k === "purchase" || k === "refund";

export function prevMonth(m: string): string {
  const [y, mo] = m.split("-").map(Number);
  return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, "0")}`;
}

export type MonthSpend = {
  month: string;
  total: number;
  refunds: number;
  byCard: Record<string, number>;
  /** vs the previous calendar month; null when that month has no spend data. */
  change: number | null;
};

/** Net spend (purchases + refunds) per month and card. Payments, fees and interest excluded. */
export function spendByMonth(txns: ReportTxn[]): MonthSpend[] {
  const acc = new Map<string, { total: number; refunds: number; byCard: Map<string, number> }>();
  for (const t of txns) {
    if (!isSpend(t.kind)) continue;
    const m = monthOf(t.date);
    const a = acc.get(m) ?? { total: 0, refunds: 0, byCard: new Map() };
    a.total += paise(t.amount);
    if (t.kind === "refund") a.refunds += paise(t.amount);
    a.byCard.set(t.cardId, (a.byCard.get(t.cardId) ?? 0) + paise(t.amount));
    acc.set(m, a);
  }
  return [...acc.keys()].sort().map((month) => {
    const a = acc.get(month)!;
    const prev = acc.get(prevMonth(month));
    return {
      month,
      total: rupees(a.total),
      refunds: rupees(a.refunds),
      byCard: Object.fromEntries([...a.byCard].map(([k, v]) => [k, rupees(v)])),
      change: prev && prev.total > 0 ? (a.total - prev.total) / prev.total : null,
    };
  });
}

/** Share of net spend per category, largest first. */
export function categoryShares(txns: ReportTxn[]) {
  const by = new Map<string, number>();
  let total = 0;
  for (const t of txns) {
    if (!isSpend(t.kind)) continue;
    const k = t.category ?? "Uncategorised";
    by.set(k, (by.get(k) ?? 0) + paise(t.amount));
    total += paise(t.amount);
  }
  return [...by]
    .map(([category, p]) => ({ category, amount: rupees(p), share: total > 0 ? p / total : 0 }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));
}

/** Merchants by net spend (refunds netted), largest first. */
export function topMerchants(txns: ReportTxn[], n = 5) {
  const by = new Map<string, { p: number; count: number }>();
  for (const t of txns) {
    if (!isSpend(t.kind)) continue;
    const e = by.get(t.merchant) ?? { p: 0, count: 0 };
    e.p += paise(t.amount);
    if (t.kind === "purchase") e.count++;
    by.set(t.merchant, e);
  }
  return [...by]
    .map(([merchant, e]) => ({ merchant, amount: rupees(e.p), count: e.count }))
    .sort((a, b) => b.amount - a.amount || a.merchant.localeCompare(b.merchant))
    .slice(0, n);
}
