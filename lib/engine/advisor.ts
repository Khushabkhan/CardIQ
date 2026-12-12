import { productUnverified, ruleFor, type Product } from "./rewards";

export type Purchase = { amount: number; category: string; international: boolean };
export type Advice = {
  productKey: string; label: string; unverified: boolean;
  ruleCategory: string | null; rate: number; pointValue: number;
  fullPoints: number; cap: number | null; capUsedBefore: number; points: number; capped: boolean;
  value: number; markup: number; markupGst: number; net: number;
};

export const FOREX_GST = 0.18;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Points earned this calendar month per cap bucket, keyed `${productKey}|${ruleCategory}`. */
export type CapUsage = Record<string, number>;

/**
 * Net value of putting one purchase on each owned card:
 * points (capped by what is left of the monthly cap) × point value − forex markup − GST on markup (international only).
 * Annual fees are excluded. Best first.
 */
export function rankCards(p: Purchase, owned: Product[], used: CapUsage = {}): Advice[] {
  return owned.map((prod) => {
    const rule = ruleFor(prod, p.category);
    const rate = rule?.rate ?? 0;
    const fullPoints = (p.amount * rate) / 100;
    const capUsedBefore = rule ? used[`${prod.key}|${rule.category}`] ?? 0 : 0;
    const room = rule?.cap == null ? Infinity : Math.max(0, rule.cap - capUsedBefore);
    const points = r2(Math.min(fullPoints, room));
    const value = r2(points * prod.pointValue);
    const forexPct = (prod.rules.find((r) => r.category === "default") ?? prod.rules[0]).forexPct;
    const markup = p.international ? r2((p.amount * forexPct) / 100) : 0;
    const markupGst = r2(markup * FOREX_GST);
    return {
      productKey: prod.key, label: prod.product, unverified: productUnverified(prod),
      ruleCategory: rule?.category ?? null, rate, pointValue: prod.pointValue,
      fullPoints: r2(fullPoints), cap: rule?.cap ?? null, capUsedBefore: r2(capUsedBefore), points,
      capped: points < r2(fullPoints), value, markup, markupGst, net: r2(value - markup - markupGst),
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
