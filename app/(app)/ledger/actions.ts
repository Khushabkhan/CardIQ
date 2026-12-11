"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { categoriseStatement, type CategoriseResult } from "@/lib/categorise";
import { isCategory, type CategorySource } from "@/lib/engine/categories";
import { audit } from "@/lib/audit";

export type CategoriseOutcome =
  | ({ ok: true; notice: string | null } & CategoriseResult)
  | { ok: false; error: string };

const NOTICE = {
  unavailable: "AI categorisation is not set up (no Bedrock key), so merchants without a rule were set to “Other”. You can change any category in the ledger.",
  error: "AI categorisation failed, so merchants without a rule were set to “Other”. You can retry from the ledger or change categories yourself.",
};

/** Categorise the given statements, or every statement with uncategorised or fallback rows. */
export async function runCategorisation(statementIds?: string[]): Promise<CategoriseOutcome> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  let ids = statementIds;
  if (!ids) {
    const { data } = await supabase.from("transactions").select("statement_id")
      .neq("kind", "payment").or("category.is.null,category_source.eq.fallback");
    ids = [...new Set((data ?? []).map((r) => r.statement_id as string))];
  }

  const counts: Record<CategorySource, number> = { override: 0, rule: 0, ai: 0, fallback: 0 };
  let aiStatus: CategoriseResult["aiStatus"] = "not-needed";
  try {
    for (const id of ids) {
      const r = await categoriseStatement(supabase, id);
      for (const k of Object.keys(counts) as CategorySource[]) counts[k] += r.counts[k];
      if (r.aiStatus !== "not-needed" && aiStatus !== "error") aiStatus = r.aiStatus;
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Categorisation failed." };
  }
  await audit(supabase, user.id, "transactions.categorised", { statements: ids.length, ...counts, aiStatus });
  revalidatePath("/", "layout");
  const notice = aiStatus === "unavailable" || aiStatus === "error" ? NOTICE[aiStatus] : null;
  return { ok: true, counts, aiStatus, notice };
}

/** User override: saved per merchant, applied to all matching transactions now and in future. */
export async function setCategory(txnId: string, category: string): Promise<{ ok: boolean; error?: string }> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  if (!isCategory(category)) return { ok: false, error: "Unknown category." };

  const { data: t } = await supabase.from("transactions").select("merchant, kind").eq("id", txnId).maybeSingle();
  if (!t?.merchant || t.kind === "payment") return { ok: false, error: "This transaction can't be categorised." };

  const up = await supabase.from("category_overrides")
    .upsert({ user_id: user.id, merchant: t.merchant, category }, { onConflict: "user_id,merchant" });
  if (up.error) return { ok: false, error: "Could not save your choice." };

  const upd = await supabase.from("transactions")
    .update({ category, category_source: "override" })
    .eq("merchant", t.merchant).neq("kind", "payment");
  if (upd.error) return { ok: false, error: "Saved, but could not update existing transactions." };

  await audit(supabase, user.id, "category.override", { merchant: t.merchant, category });
  revalidatePath("/", "layout");
  return { ok: true };
}
