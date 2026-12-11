import { monthOf, paise, prevMonth, rupees, type ReportTxn } from "./spend";

export type Recurring = {
  merchant: string;
  category: string | null;
  typical: number; // median monthly amount
  months: string[]; // consecutive months in the run
  yearly: number; // typical × 12 (estimate)
};

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
};

/**
 * Recurring charges: same merchant, monthly amount within ±tolerance of the run's median,
 * for at least minMonths consecutive calendar months. Purchases only.
 * For each merchant the longest qualifying run is reported (latest wins ties).
 */
export function findRecurring(txns: ReportTxn[], tolerance = 0.1, minMonths = 3): Recurring[] {
  const byMerchant = new Map<string, { months: Map<string, number>; category: string | null }>();
  for (const t of txns) {
    if (t.kind !== "purchase") continue;
    const e = byMerchant.get(t.merchant) ?? { months: new Map(), category: t.category };
    const m = monthOf(t.date);
    e.months.set(m, (e.months.get(m) ?? 0) + paise(t.amount));
    e.category = t.category ?? e.category;
    byMerchant.set(t.merchant, e);
  }

  const out: Recurring[] = [];
  for (const [merchant, { months, category }] of byMerchant) {
    const ms = [...months.keys()].sort();
    let best: string[] = [];
    for (let i = 0; i < ms.length; i++) {
      for (let j = i; j < ms.length; j++) {
        if (j > i && prevMonth(ms[j]) !== ms[j - 1]) break; // gap ends the run
        const run = ms.slice(i, j + 1);
        const amounts = run.map((m) => months.get(m)!);
        const med = median(amounts);
        if (amounts.some((a) => Math.abs(a - med) > tolerance * med)) continue;
        if (run.length >= best.length) best = run;
      }
    }
    if (best.length >= minMonths) {
      const typical = median(best.map((m) => months.get(m)!));
      out.push({ merchant, category, typical: rupees(typical), months: best, yearly: rupees(typical * 12) });
    }
  }
  return out.sort((a, b) => b.yearly - a.yearly);
}
