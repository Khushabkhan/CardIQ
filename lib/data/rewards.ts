import type { SupabaseClient } from "@supabase/supabase-js";
import { groupProducts, productKey, type Product, type RuleRow } from "@/lib/engine/rewards";
import { loadReportData } from "./report";

export type Assumptions = { pointValues?: Record<string, number> };
export const cardPvKey = (cardId: string) => `card:${cardId}`;

/** Card rules as engine rows. */
export async function loadRules(supabase: SupabaseClient): Promise<RuleRow[] | null> {
  const { data, error } = await supabase.from("card_rules")
    .select("issuer, product, category, rate_points_per_100, point_value_rupees, monthly_cap_points, forex_markup_pct, annual_fee, source_url, merchant_pattern, cap_group, verified_on, notes, version")
    .order("version", { ascending: false });
  if (error) return null;
  return (data ?? []).map((r) => ({
    issuer: r.issuer, product: r.product, category: r.category,
    rate: Number(r.rate_points_per_100), pointValue: Number(r.point_value_rupees),
    cap: r.monthly_cap_points == null ? null : Number(r.monthly_cap_points),
    forexPct: r.forex_markup_pct == null ? null : Number(r.forex_markup_pct),
    annualFee: r.annual_fee == null ? null : Number(r.annual_fee),
    sourceUrl: r.source_url, merchantPattern: r.merchant_pattern, capGroup: r.cap_group,
    verifiedOn: r.verified_on, notes: r.notes,
  }));
}

/** Everything the rewards page needs, for the signed-in user (RLS). */
export async function loadRewardsData(supabase: SupabaseClient) {
  const [rules, owned, cards, entries, profile, report] = await Promise.all([
    loadRules(supabase),
    supabase.from("owned_products").select("id, issuer, product").order("created_at"),
    supabase.from("cards").select("id, issuer, product, last4, owned_product_id").order("created_at"),
    supabase.from("reward_entries")
      .select("card_id, opening, earned, redeemed, expired, closing, expiring_soon, statements(statement_date, source)")
      .returns<DbEntry[]>(),
    supabase.from("profiles").select("assumptions").maybeSingle(),
    loadReportData(supabase),
  ]);
  if (!rules || owned.error || cards.error || entries.error || profile.error || !report) return null;

  const overrides = ((profile.data?.assumptions ?? {}) as Assumptions).pointValues ?? {};
  const products = groupProducts(rules, overrides);
  const byKey = new Map(products.map((p) => [p.key, p]));
  const ownedRows = (owned.data ?? []).map((o) => ({ id: o.id as string, key: productKey(o.issuer, o.product) }));
  const ownedProducts = ownedRows.map((o) => byKey.get(o.key)).filter((p): p is Product => !!p);

  const cardList = (cards.data ?? []).map((c) => {
    const link = ownedRows.find((o) => o.id === c.owned_product_id);
    const product = link ? byKey.get(link.key) ?? null : null;
    const own = overrides[cardPvKey(c.id)];
    return {
      id: c.id as string, last4: c.last4 as string, issuer: c.issuer as string,
      label: `${c.issuer} ${product?.product ?? c.product ?? ""} ••${c.last4}`.replace(/\s+/g, " "),
      ownedProductId: (c.owned_product_id as string | null) ?? null, product,
      pointValue: product ? product.pointValue : own ?? null,
      pvSource: product ? ("product" as const) : own != null ? ("card" as const) : null,
    };
  });

  const rewardRows = (entries.data ?? []).map((e) => ({
    cardId: e.card_id, statementDate: e.statements?.statement_date ?? "", source: e.statements?.source,
    opening: Number(e.opening), earned: Number(e.earned), redeemed: Number(e.redeemed),
    expired: e.expired == null ? null : Number(e.expired), closing: Number(e.closing), expiringSoon: e.expiring_soon,
  })).sort((a, b) => a.statementDate.localeCompare(b.statementDate));

  return { products, overrides, ownedRows, ownedProducts, cards: cardList, rewardRows, txns: report.txns, statements: report.statements, sample: report.sample };
}

type DbEntry = {
  card_id: string; opening: number; earned: number; redeemed: number; expired: number | null; closing: number;
  expiring_soon: string | null; statements: { statement_date: string; source: string } | null;
};
