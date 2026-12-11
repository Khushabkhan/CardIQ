"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { statementSchema } from "@/lib/parser/schema";
import { reconcile } from "@/lib/parser/reconcile";
import { audit } from "@/lib/audit";
import { normaliseMerchant } from "@/lib/engine/merchant";

export type SaveResult = { ok: true; statementId: string } | { ok: false; error: string };

/** Saves a reviewed statement. The uploaded file and password never reach the server. */
export async function saveStatement(
  input: unknown,
  product: string,
  confirmedMismatch: boolean,
): Promise<SaveResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const parsed = statementSchema.safeParse(input);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `Check "${i.path.join(".")}": ${i.message}` };
  }
  const s = parsed.data;
  const rec = reconcile(s);
  if (!rec.ok && !confirmedMismatch) {
    return { ok: false, error: "The totals do not match. Confirm to save anyway." };
  }

  // Find or create the card (last 4 digits only).
  let { data: card } = await supabase
    .from("cards").select("id, product")
    .eq("issuer", s.issuer).eq("last4", s.last4).maybeSingle();
  if (!card) {
    const ins = await supabase.from("cards")
      .insert({ user_id: user.id, issuer: s.issuer, last4: s.last4, product: product || null })
      .select("id, product").single();
    if (ins.error) return { ok: false, error: "Could not save the card." };
    card = ins.data;
  } else if (product && product !== card.product) {
    await supabase.from("cards").update({ product }).eq("id", card.id);
  }

  const st = await supabase.from("statements").insert({
    user_id: user.id, card_id: card.id,
    statement_date: s.statementDate, due_date: s.dueDate,
    total_due: s.totalDue, min_due: s.minDue, credit_limit: s.creditLimit,
    opening: s.opening, finance: s.finance, source: s.source,
    reconciled: rec.ok, user_confirmed: !rec.ok && confirmedMismatch,
  }).select("id").single();
  if (st.error) {
    return {
      ok: false,
      error: st.error.code === "23505"
        ? `A statement dated ${s.statementDate} for card ••${s.last4} is already saved.`
        : "Could not save the statement.",
    };
  }
  const statementId = st.data.id;

  const rows = s.txns.map((t) => ({
    user_id: user.id, statement_id: statementId, card_id: card.id,
    date: t.date, description: t.description, amount: t.amount,
    merchant: normaliseMerchant(t.description, t.kind),
    kind: t.kind, currency: t.currency ?? null,
  }));
  const r = s.rewards;
  const [tx, rw] = await Promise.all([
    rows.length ? supabase.from("transactions").insert(rows) : { error: null },
    supabase.from("reward_entries").insert({
      user_id: user.id, card_id: card.id, statement_id: statementId,
      opening: r.opening, earned: r.earned, redeemed: r.redeemed,
      expired: r.expired, closing: r.closing, expiring_soon: r.expiringSoon,
    }),
  ]);
  if (tx.error || rw.error) {
    await supabase.from("statements").delete().eq("id", statementId); // cascades
    return { ok: false, error: "Could not save the transactions. Nothing was saved." };
  }

  await audit(supabase, user.id, "statement.saved", {
    statement_id: statementId, source: s.source, reconciled: rec.ok, txns: rows.length,
  });
  revalidatePath("/", "layout");
  return { ok: true, statementId };
}
