import { inr, pct } from "@/lib/format";
import type { CostRow } from "./costs";
import type { Facts } from "./narrative";
import type { Recurring } from "./recurring";
import { prevMonth, type MonthSpend } from "./spend";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

export const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;

/** Every figure the narrative may mention, formatted from computed values. */
export function buildFacts(i: {
  month: MonthSpend;
  shares: { category: string; share: number }[];
  recurring: Recurring[];
  costs?: CostRow;
  cardCount: number;
}): Facts {
  const { month: m } = i;
  const top = i.shares.find((s) => s.category !== "Uncategorised"); // never name "Uncategorised" as a category
  const change = m.change === null ? "" :
    Math.abs(m.change) < 0.0005 ? "no change" :
    `${m.change > 0 ? "an increase" : "a decrease"} of ${pct(Math.abs(m.change))}`;
  const recurringYearly = i.recurring.reduce((a, r) => a + Math.round(r.yearly * 100), 0) / 100;
  return {
    month: monthLabel(m.month),
    spend: inr(m.total),
    cards: `${i.cardCount} card${i.cardCount === 1 ? "" : "s"}`,
    change,
    prevMonth: change ? monthLabel(prevMonth(m.month)) : "",
    topCategory: top ? top.category : "",
    topCategoryShare: top ? pct(top.share) : "",
    refunds: m.refunds < 0 ? inr(-m.refunds) : "",
    costs: i.costs && i.costs.total > 0 ? inr(i.costs.total) : "",
    recurringCount: i.recurring.length ? String(i.recurring.length) : "",
    recurringYearly: i.recurring.length ? inr(recurringYearly) : "",
  };
}

/** "2026-11" → "Nov ’26" (chart axis). */
export const monthShort = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1].slice(0, 3)} ’${m.slice(2, 4)}`;
