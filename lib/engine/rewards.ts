import { isSpend, monthOf, paise, rupees, type ReportTxn } from "./spend";

/**
 * One card_rules row. rate = points per ₹100; cap = monthly points cap (null = no cap).
 * merchantPattern: matches merchants whose name contains it. capGroup: rows sharing ONE cap.
 * forexPct / annualFee null = not confirmed. category "Merchant: x" is a label only.
 */
export type RuleRow = {
  issuer: string; product: string; category: string;
  rate: number; pointValue: number; cap: number | null; forexPct: number | null;
  verifiedOn: string | null; notes: string | null;
  merchantPattern?: string | null; capGroup?: string | null; annualFee?: number | null; sourceUrl?: string | null;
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

/** Lowercase letters and digits only, so "Cult.fit" matches "CULT FIT" and "marks & spencer" matches "MARKS SPENCER". */
const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** True when the rule's merchant pattern is contained in the merchant name (case-insensitive). */
export const merchantMatches = (r: RuleRow, merchant: string | null | undefined) =>
  !!r.merchantPattern && !!merchant && compact(merchant).includes(compact(r.merchantPattern));

/**
 * The rule that applies: a matching merchant rule (highest rate) beats the category rule, which beats 'default'.
 * Merchant rows are never matched by category, since their category value is only a label.
 */
export function ruleFor(p: Product, category: string, merchant?: string | null): RuleRow | null {
  const byMerchant = p.rules.filter((r) => merchantMatches(r, merchant)).sort((a, b) => b.rate - a.rate)[0];
  return byMerchant
    ?? p.rules.find((r) => !r.merchantPattern && r.category === category)
    ?? p.rules.find((r) => !r.merchantPattern && r.category === "default")
    ?? null;
}

/** Cap bucket: rules in the same cap_group share one cap; otherwise each rule has its own. */
export const capKey = (p: Product, r: RuleRow) => `${p.key}|${r.capGroup ?? r.category}`;

/** The product's forex markup %, or null when not confirmed. */
export const forexOf = (p: Product) =>
  (p.rules.find((r) => r.category === "default" && !r.merchantPattern) ?? p.rules[0]).forexPct
  ?? p.rules.find((r) => r.forexPct != null)?.forexPct ?? null;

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
  month: string; category: string; merchant: string; productKey: string | null; label: string;
  ruleCategory: string | null; capKey: string | null;
  spend: number; rate: number; points: number; pointValue: number; value: number; capped: boolean;
};
export type Caps = Map<string, number>; // capKey -> points used this month

/**
 * The rules a purchase can earn on, in order: matching merchant rules, then the category rule
 * (or 'default' if none). A 0-rate category rule (e.g. fuel) blocks the default.
 */
export function applicableRules(p: Product, category: string, merchant?: string | null): RuleRow[] {
  const byMerchant = p.rules.filter((r) => merchantMatches(r, merchant)).sort((a, b) => b.rate - a.rate);
  const base = ruleFor(p, category, null);
  return base ? [...byMerchant, base] : byMerchant;
}

/**
 * Spends `spendP` paise in one month on the best-paying rules first (₹ per ₹100) across `products`,
 * moving to the next best rule once a cap is hit: past a merchant cap the card still earns its category/default rate;
 * past a category cap it earns nothing more on that card. Unrewarded spend is a 0-value leg.
 * `caps` carries points already used per cap bucket and is updated.
 */
export function earn(
  month: string, category: string, merchant: string, spendP: number, products: Product[], caps: Caps,
): Leg[] {
  const options = products
    .flatMap((p) => applicableRules(p, category, merchant).map((r) => ({ p, r })))
    .filter((o) => o.r.rate > 0)
    .sort((a, b) => b.r.rate * b.p.pointValue - a.r.rate * a.p.pointValue || a.p.key.localeCompare(b.p.key));
  const legs: Leg[] = [];
  let left = spendP;
  for (const { p, r } of options) {
    if (left <= 0) break;
    const key = capKey(p, r);
    const used = caps.get(key) ?? 0;
    const room = r.cap == null ? Infinity : Math.max(0, r.cap - used);
    if (room <= 0) continue;
    const full = (left * r.rate) / 10000; // paise × points per ₹100
    const points = Math.min(full, room);
    const spent = points === full ? left : Math.round((points * 10000) / r.rate);
    caps.set(key, used + points);
    legs.push({
      month, category, merchant, productKey: p.key, label: p.product, ruleCategory: r.category, capKey: key,
      spend: rupees(spent), rate: r.rate, points: round2(points), pointValue: p.pointValue,
      value: pointsToRupees(points, p.pointValue), capped: points < full,
    });
    left -= spent;
  }
  if (left > 0) {
    legs.push({ month, category, merchant, productKey: null, label: "No earning rule", ruleCategory: null, capKey: null,
      spend: rupees(left), rate: 0, points: 0, pointValue: 0, value: 0, capped: false });
  }
  return legs;
}

/** Categories in a fixed order: biggest spend first (so caps go to the largest category), then by name. */
const sumP = (xs: number[]) => rupees(xs.reduce((a, x) => a + paise(x), 0));
const SEP = "\u0001";

/** Net spend in paise per month → group → "category␁merchant" (purchases + refunds). */
function spendBy(txns: ReportTxn[], group: (t: ReportTxn) => string) {
  const m = new Map<string, Map<string, Map<string, number>>>();
  for (const t of txns) {
    if (!isSpend(t.kind)) continue;
    const month = monthOf(t.date);
    const g = m.get(month) ?? new Map<string, Map<string, number>>();
    const c = g.get(group(t)) ?? new Map<string, number>();
    const k = `${t.category ?? "Uncategorised"}${SEP}${t.merchant ?? ""}`;
    c.set(k, (c.get(k) ?? 0) + paise(t.amount));
    g.set(group(t), c);
    m.set(month, g);
  }
  return m;
}

/**
 * Spend chunks in a fixed order: biggest first (so caps go to the largest spend), then by name.
 * A merchant's net refund is netted against the same category's other merchants (largest first); never below 0.
 */
function ordered(c: Map<string, number>) {
  const chunks = [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k, p]) => { const [cat, merchant] = k.split(SEP); return { cat, merchant, p }; });
  for (const cat of new Set(chunks.map((x) => x.cat))) {
    let refund = -chunks.filter((x) => x.cat === cat && x.p < 0).reduce((a, x) => a + x.p, 0);
    for (const x of chunks) if (x.cat === cat && x.p > 0 && refund > 0) {
      const take = Math.min(x.p, refund);
      x.p -= take;
      refund -= take;
    }
  }
  return chunks.filter((x) => x.p > 0);
}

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
    for (const { cat, merchant, p } of ordered(byAll.get("all")!)) best.push(...earn(month, cat, merchant, p, owned, caps));
  }

  const actual: Leg[] = [];
  const unknown = new Set<string>(); // categories with spend on a card not linked to a product
  for (const [month, byCard] of spendBy(txns, (t) => t.cardId)) {
    for (const [cardId, cats] of byCard) {
      const product = cardProduct[cardId] ?? null;
      const caps: Caps = new Map();
      for (const { cat, merchant, p } of ordered(cats)) {
        if (!product) unknown.add(cat);
        else actual.push(...earn(month, cat, merchant, p, [product], caps));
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
