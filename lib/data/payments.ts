import type { SupabaseClient } from "@supabase/supabase-js";
import type { PayStatement } from "@/lib/engine/payments";
import type { TxnKind } from "@/lib/engine/categories";

/** Statements with their payment, fee and interest rows, plus card labels (RLS: own rows only). */
export async function loadPaymentData(supabase: SupabaseClient) {
  const [st, tx, cd] = await Promise.all([
    supabase.from("statements").select("id, card_id, statement_date, due_date, total_due, min_due, credit_limit, finance, source"),
    supabase.from("transactions").select("statement_id, date, amount, kind, description").in("kind", ["payment", "fee", "interest"]),
    supabase.from("cards").select("id, issuer, product, last4").order("created_at"),
  ]);
  if (st.error || tx.error || cd.error) return null;
  const statements: PayStatement[] = (st.data ?? []).map((s) => ({
    id: s.id, cardId: s.card_id, statementDate: s.statement_date, dueDate: s.due_date,
    totalDue: Number(s.total_due), minDue: Number(s.min_due),
    creditLimit: s.credit_limit == null ? null : Number(s.credit_limit), finance: Number(s.finance),
    txns: (tx.data ?? []).filter((t) => t.statement_id === s.id)
      .map((t) => ({ date: t.date, amount: Number(t.amount), kind: t.kind as TxnKind, description: t.description })),
  }));
  const cards = (cd.data ?? []).map((c) => ({ id: c.id as string, label: `${c.issuer} ${c.product ?? ""} ••${c.last4}`.replace(/\s+/g, " ") }));
  return { statements, cards, sample: (st.data ?? []).some((s) => s.source === "sample") };
}
