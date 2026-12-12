import { earn, forexOf, productUnverified, type Leg, type Product } from "./rewards";

export type Purchase = { amount: number; category: string; merchant?: string; international: boolean };
export type Advice = {
  productKey: string; label: string; unverified: boolean;
  legs: Leg[];                 // each rule the purchase earned on, in order (merchant → category/default)
  capUsedBefore: Record<string, number>;
  points: number; pointValue: number; value: number;
  forexPct: number | null;     // null = not confirmed, treated as 0
  markup: number; markupGst: number; net: number;
  forexUnknown: boolean;       // international purchase but the card's forex markup is not confirmed
};

export const FOREX_GST = 0.18;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Points earned this calendar month per cap bucket (see capKey). */
export type CapUsage = Record<string, number>;

/**
 * Net value of putting one purchase on each owned card:
 * points (merchant rule first, then category/default; caps shared by cap group, minus what this month used)
 * × point value − forex markup − GST on markup (international only; unknown markup counts as 0).
 * Annual fees are excluded. Best first.
 */
export function rankCards(p: Purchase, owned: Product[], used: CapUsage = {}): Advice[] {
  return owned.map((prod) => {
    const caps = new Map(Object.entries(used));
    const legs = earn("", p.category, p.merchant ?? "", Math.round(p.amount * 100), [prod], caps);
    const points = r2(legs.reduce((a, l) => a + l.points, 0));
    const value = r2(legs.reduce((a, l) => a + l.value, 0));
    const forexPct = forexOf(prod);
    const markup = p.international ? r2((p.amount * (forexPct ?? 0)) / 100) : 0;
    const markupGst = r2(markup * FOREX_GST);
    const capUsedBefore = Object.fromEntries(legs.filter((l) => l.capKey).map((l) => [l.capKey!, r2(used[l.capKey!] ?? 0)]));
    return {
      productKey: prod.key, label: prod.product, unverified: productUnverified(prod), legs, capUsedBefore,
      points, pointValue: prod.pointValue, value, forexPct, markup, markupGst,
      net: r2(value - markup - markupGst), forexUnknown: p.international && forexPct == null,
    };
  }).sort((a, b) => b.net - a.net || a.label.localeCompare(b.label));
}

/** Reads an amount from text: "₹80,000", "Rs 1,299.50", "80k", "1.2 lakh". Null if none. */
export function parseAmount(text: string): number | null {
  const m = text.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k|thousand|l|lakh|lac|cr|crore)?\b/i);
  if (!m) return null;
  const mult: Record<string, number> = { k: 1e3, thousand: 1e3, l: 1e5, lakh: 1e5, lac: 1e5, cr: 1e7, crore: 1e7 };
  return r2(Number(m[1]) * (m[2] ? mult[m[2].toLowerCase()] : 1));
}
