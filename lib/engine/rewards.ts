import { isSpend, monthOf, paise, rupees, type ReportTxn } from "./spend";

/** One card_rules row. rate = points per ₹100; cap = monthly points cap for this row (null = no cap). */
export type RuleRow = {
  issuer: string; product: string; category: string;
  rate: number; pointValue: number; cap: number | null; forexPct: number;
  verifiedOn: string | null; notes: string | null;
};
export type Product = { key: string; issuer: string; product: string; rules: RuleRow[]; pointValue: number };

export const productKey = (issuer: string, product: string) => `${issuer}|${product}`;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** A rule is unverified if it has no verified_on date or its notes say "to be verified". */
export const isUnverified = (r: Pick<RuleRow, "verifiedOn" | "notes">) =>
  !r.verifiedOn || /to be verified/i.test(r.notes ?? "");
export const productUnverified = (p: Product) => p.rules.some(isUnverified);

/** Groups rule rows into products. Point value = the user's override, else the rules' value. */
export function groupProducts(rows: RuleRow[], overrides: Record<string, number> = {}): Product[] {
  const map = new Map<string, Product>();
  for (const r of rows) {
    const key = productKey(r.issuer, r.product);
    const p = map.get(key) ?? { key, issuer: r.issuer, product: r.product, rules: [], pointValue: 0 };
    p.rules.push(r);
    map.set(key, p);
  }
  for (const p of map.values()) {
    const base = (p.rules.find((r) => r.category === "default") ?? p.rules[0]).pointValue;
    p.pointValue = overrides[p.key] ?? base;
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}

/** The rule that applies to a category: its own row, else the product's 'default' row, else none. */
export const ruleFor = (p: Product, category: string) =>
  p.rules.find((r) => r.category === category) ?? p.rules.find((r) => r.category === "default") ?? null;

// ---------- Points ledger ----------

export type RewardEntry = { opening: number; earned: number; redeemed: number; expired: number | null; closing: number };

/** Adjusted = whatever the statement's closing balance doesn't explain (bonus, reversal…). Missing expiry counts as 0. */
export const withAdjusted = <E extends RewardEntry>(e: E) => ({
  ...e,
  adjusted: round2(e.closing - e.opening - e.earned + e.redeemed + (e.expired ?? 0)),
});

export const pointsToRupees = (points: number, pointValue: number) => round2(points * pointValue);

// ---------- Earning with caps ----------

/** One piece of the working: this much spend earned on this product's rule. */
export type Leg = {
  month: string; category: string; productKey: string | null; label: string; ruleCategory: string | null;
  spend: number; rate: number; points: number; pointValue: number; value: number; capped: boolean;
};
type Caps = Map<string, number>; // `${productKey}|${ruleCategory}` -> points used this month

/**
 * Spends `spendP` paise of one category in one month on the best-paying cards first (₹ per ₹100),
 * moving to the next card once a monthly cap is hit. Spend no card rewards is a 0-value leg.
 */
function earn(month: string, category: string, spendP: number, products: Product[], caps: Caps): Leg[] {
  const options = products
    .map((p) => ({ p, r: ruleFor(p, category) }))
    .filter((o): o is { p: Product; r: RuleRow } => !!o.r && o.r.rate > 0)
    .sort((a, b) => b.r.rate * b.p.pointValue - a.r.rate * a.p.pointValue || a.p.key.localeCompare(b.p.key));
  const legs: Leg[] = [];
  let left = spendP;
  for (const { p, r } of options) {
    if (left <= 0) break;
    const capKey = `${p.key}|${r.category}`;
    const used = caps.get(capKey) ?? 0;
    const room = r.cap == null ? Infinity : Math.max(0, r.cap - used);
    if (room <= 0) continue;
    const full = (left * r.rate) / 10000; // paise × points per ₹100
    const points = Math.min(full, room);
    const spent = points === full ? left : Math.round((points * 10000) / r.rate);
    caps.set(capKey, used + points);
    legs.push({
      month, category, productKey: p.key, label: p.product, ruleCategory: r.category,
      spend: rupees(spent), rate: r.rate, points: round2(points), pointValue: p.pointValue,
      value: pointsToRupees(points, p.pointValue), capped: points < full,
    });
    left -= spent;
  }
  if (left > 0) {
    legs.push({ month, category, productKey: null, label: "No earning rule", ruleCategory: null,
      spend: rupees(left), rate: 0, points: 0, pointValue: 0, value: 0, capped: false });
  }
  return legs;
}

const sumP = (xs: number[]) => rupees(xs.reduce((a, x) => a + paise(x), 0));

/** Net spend (purchases + refunds, never below 0) per month → group → category. */
function spendBy(txns: ReportTxn[], group: (t: ReportTxn) => string) {
  const m = new Map<string, Map<string, Map<string, number>>>();
  for (const t of txns) {
    if (!isSpend(t.kind)) continue;
    const month = monthOf(t.date);
    const g = m.get(month) ?? new Map<string, Map<string, number>>();
    const c = g.get(group(t)) ?? new Map<string, number>();
    const cat = t.category ?? "Uncategorised";
    c.set(cat, (c.get(cat) ?? 0) + paise(t.amount));
    g.set(group(t), c);
    m.set(month, g);
  }
  return m;
}

/** Categories in a fixed order: biggest spend first (so caps go to the largest category), then by name. */
const ordered = (c: Map<string, number>) =>
  [...c.entries()].filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

export type EfficiencyRow = {
  category: string; spend: number;
  potentialPoints: number; potentialValue: number;
  bestCard: string | null; bestRate: number;   // rate of the card that earned most in this category
  potentialPct: number;                        // potential value / spend (after caps)
  actualValue: number | null; actualPct: number | null; actualCards: string[];
  difference: number | null;
  bestLegs: Leg[]; actualLegs: Leg[];
};

/**
 * Reward efficiency (an ESTIMATE from card_rules).
 * potential: each month, each category's spend (all cards together) on the user's best owned card, respecting caps.
 * actual (rule-based): each card's spend on its linked product's rules; null if any spend is on an unlinked card.
 */
export function rewardEfficiency(
  txns: ReportTxn[], owned: Product[], cardProduct: Record<string, Product | null>,
) {
  const best: Leg[] = [];
  for (const [month, byAll] of spendBy(txns, () => "all")) {
    const caps: Caps = new Map();
    for (const [cat, p] of ordered(byAll.get("all")!)) best.push(...earn(month, cat, p, owned, caps));
  }

  const actual: Leg[] = [];
  const unknown = new Set<string>(); // categories with spend on a card not linked to a product
  for (const [month, byCard] of spendBy(txns, (t) => t.cardId)) {
    for (const [cardId, cats] of byCard) {
      const product = cardProduct[cardId] ?? null;
      const caps: Caps = new Map();
      for (const [cat, p] of ordered(cats)) {
        if (!product) unknown.add(cat);
        else actual.push(...earn(month, cat, p, [product], caps));
      }
    }
  }

  const cats = [...new Set(best.map((l) => l.category))];
  const rows: EfficiencyRow[] = cats.map((category) => {
    const bl = best.filter((l) => l.category === category);
    const al = actual.filter((l) => l.category === category);
    const spend = sumP(bl.map((l) => l.spend));
    const potentialValue = sumP(bl.map((l) => l.value));
    const byCard = new Map<string, { value: number; rate: number }>();
    for (const l of bl) if (l.productKey) {
      const c = byCard.get(l.label) ?? { value: 0, rate: l.rate };
      c.value += paise(l.value);
      byCard.set(l.label, c);
    }
    const top = [...byCard.entries()].sort((a, b) => b[1].value - a[1].value || a[0].localeCompare(b[0]))[0];
    const actualValue = unknown.has(category) ? null : sumP(al.map((l) => l.value));
    return {
      category, spend,
      potentialPoints: round2(bl.reduce((a, l) => a + l.points, 0)), potentialValue,
      bestCard: top?.[0] ?? null, bestRate: top?.[1].rate ?? 0,
      potentialPct: spend ? potentialValue / spend : 0,
      actualValue, actualPct: actualValue == null || !spend ? null : actualValue / spend,
      actualCards: [...new Set(al.map((l) => l.label))],
      difference: actualValue == null ? null : round2(potentialValue - actualValue),
      bestLegs: bl, actualLegs: al,
    };
  }).sort((a, b) => b.spend - a.spend || a.category.localeCompare(b.category));

  const potential = sumP(rows.map((r) => r.potentialValue));
  const actualEstimate = rows.some((r) => r.actualValue == null) ? null : sumP(rows.map((r) => r.actualValue!));
  return { rows, potential, actualEstimate };
}

/**
 * Value of points the statements say were earned. Null if any card with earned points has no point value.
 * left on the table = potential − this.
 */
export function earnedValue(entries: { cardId: string; earned: number }[], pointValueOf: (cardId: string) => number | null) {
  let total = 0;
  for (const e of entries) {
    const pv = pointValueOf(e.cardId);
    if (pv == null) { if (e.earned) return null; continue; }
    total += paise(pointsToRupees(e.earned, pv));
  }
  return rupees(total);
}
