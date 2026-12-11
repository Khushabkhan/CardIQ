import type { SupabaseClient } from "@supabase/supabase-js";
import { categoriseMerchants, type AiStatus } from "@/lib/ai";
import { isCategory, resolveCategory, ruleCategory, type Category, type CategorySource, type TxnKind } from "@/lib/engine/categories";
import { normaliseMerchant } from "@/lib/engine/merchant";

export type CategoriseResult = {
  counts: Record<CategorySource, number>;
  aiStatus: AiStatus | "not-needed";
};

type Row = { id: string; description: string; merchant: string | null; kind: TxnKind };

/**
 * Categorises every transaction of one statement:
 * override > rule > previously AI-categorised merchant (DB cache) > ONE batched AI call > "Other".
 * Safe to re-run; existing AI categories are reused, failed ones are retried.
 */
export async function categoriseStatement(supabase: SupabaseClient, statementId: string): Promise<CategoriseResult> {
  const { data: rows, error } = await supabase
    .from("transactions").select("id, description, merchant, kind")
    .eq("statement_id", statementId).returns<Row[]>();
  if (error) throw new Error("Could not load transactions");

  const txns = (rows ?? []).map((r) => ({ ...r, merchant: r.merchant ?? normaliseMerchant(r.description, r.kind) }));
  const merchants = [...new Set(txns.map((t) => t.merchant))];

  const { data: ov } = await supabase.from("category_overrides").select("merchant, category").in("merchant", merchants);
  const overrides = new Map((ov ?? []).filter((o) => isCategory(o.category)).map((o) => [o.merchant as string, o.category as Category]));

  const needAi = [...new Set(txns
    .filter((t) => t.kind !== "payment" && !overrides.has(t.merchant) && !ruleCategory(t.kind, t.merchant))
    .map((t) => t.merchant))];

  // Cache 1: merchants this user already had categorised by the AI.
  const known = new Map<string, Category>();
  if (needAi.length) {
    const { data: prev } = await supabase.from("transactions").select("merchant, category")
      .in("merchant", needAi).eq("category_source", "ai");
    for (const p of prev ?? []) if (isCategory(p.category)) known.set(p.merchant, p.category);
  }
  // Cache 2 (in memory) and the single model call happen inside categoriseMerchants.
  const remaining = needAi.filter((m) => !known.has(m));
  const ai = remaining.length ? await categoriseMerchants(remaining) : null;

  const counts: Record<CategorySource, number> = { override: 0, rule: 0, ai: 0, fallback: 0 };
  const groups = new Map<string, { merchant: string; category: Category | null; source: CategorySource | null; ids: string[] }>();
  for (const t of txns) {
    const r = resolveCategory({
      kind: t.kind, merchant: t.merchant,
      override: overrides.get(t.merchant), ai: known.get(t.merchant) ?? ai?.categories.get(t.merchant),
    });
    if (r.source) counts[r.source]++;
    const key = `${t.merchant}|${r.category}|${r.source}`;
    const g = groups.get(key) ?? { merchant: t.merchant, category: r.category, source: r.source, ids: [] };
    g.ids.push(t.id);
    groups.set(key, g);
  }

  const results = await Promise.all([...groups.values()].map((g) =>
    supabase.from("transactions")
      .update({ merchant: g.merchant, category: g.category, category_source: g.source })
      .in("id", g.ids)));
  if (results.some((r) => r.error)) throw new Error("Could not save categories");

  return { counts, aiStatus: ai ? ai.status : "not-needed" };
}
