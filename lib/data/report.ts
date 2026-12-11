import type { SupabaseClient } from "@supabase/supabase-js";
import type { TxnKind } from "@/lib/engine/categories";
import { normaliseMerchant } from "@/lib/engine/merchant";
import type { ReportTxn } from "@/lib/engine/spend";

/** Validated categorical palette for cards (dark surface); colour follows the card, not its rank. */
export const CARD_COLORS = ["#0f9e8e", "#e76624", "#338ced", "#d28e05"];
export const OTHER_CARDS = { key: "other", label: "Other cards", color: "#6b7280" };

export type CardSeries = { id: string; key: string; label: string; color: string };

type DbTxn = {
  date: string; amount: number; kind: TxnKind; merchant: string | null; category: string | null;
  card_id: string; description: string; statements: { source: string } | null;
};

/** Loads the signed-in user's rows (RLS) into engine inputs. */
export async function loadReportData(supabase: SupabaseClient) {
  const [tx, st, cd] = await Promise.all([
    supabase.from("transactions")
      .select("date, amount, kind, merchant, category, card_id, description, statements(source)")
      .returns<DbTxn[]>(),
    supabase.from("statements").select("card_id, statement_date, finance, source"),
    supabase.from("cards").select("id, issuer, product, last4").order("created_at"),
  ]);
  if (tx.error || st.error || cd.error) return null;

  const cards: CardSeries[] = (cd.data ?? []).map((c, i) => {
    const label = `${c.issuer} ${c.product ?? ""} ••${c.last4}`.replace(/\s+/g, " ");
    return i < CARD_COLORS.length
      ? { id: c.id, key: c.id, label, color: CARD_COLORS[i] }
      : { id: c.id, ...OTHER_CARDS }; // a 5th+ card folds into "Other cards"
  });

  const txns: ReportTxn[] = (tx.data ?? []).map((t) => ({
    date: t.date, amount: Number(t.amount), kind: t.kind, category: t.category,
    merchant: t.merchant ?? normaliseMerchant(t.description, t.kind),
    cardId: t.card_id, description: t.description,
  }));
  const statements = (st.data ?? []).map((s) => ({
    cardId: s.card_id as string, statementDate: s.statement_date as string, finance: Number(s.finance),
  }));
  const sample = (st.data ?? []).some((s) => s.source === "sample");
  return { txns, statements, cards, sample };
}
