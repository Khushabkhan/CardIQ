import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import { filterTxns, monthsOf, summarise, type LedgerFilter } from "@/lib/engine/ledger";
import { normaliseMerchant } from "@/lib/engine/merchant";
import type { CategorySource, TxnKind } from "@/lib/engine/categories";
import { SampleBadge } from "@/components/SampleBadge";
import { Filters } from "@/components/ledger/Filters";
import { LedgerTable, type LedgerRow } from "@/components/ledger/LedgerTable";
import { CategoriseButton } from "@/components/ledger/CategoriseButton";

type DbTxn = {
  id: string; date: string; description: string; merchant: string | null; amount: number;
  kind: TxnKind; currency: string | null; category: string | null;
  category_source: CategorySource | null; card_id: string;
  statements: { source: "sample" | "parsed" } | null;
};
type DbCard = { id: string; issuer: string; product: string | null; last4: string };

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

export default async function LedgerPage({ searchParams }: PageProps<"/ledger">) {
  const sp = await searchParams;
  const filter: LedgerFilter = { card: one(sp.card), month: one(sp.month), category: one(sp.category), q: one(sp.q) };

  const { supabase } = await requireUser();
  const [tx, cd] = await Promise.all([
    supabase.from("transactions")
      .select("id, date, description, merchant, amount, kind, currency, category, category_source, card_id, statements(source)")
      .order("date", { ascending: false }).returns<DbTxn[]>(),
    supabase.from("cards").select("id, issuer, product, last4").returns<DbCard[]>(),
  ]);
  if (tx.error || cd.error) {
    return <p role="alert" className="text-danger">Could not load your transactions. Please refresh.</p>;
  }

  const cardLabel = new Map((cd.data ?? []).map((c) => [c.id, `${c.issuer} ${c.product ?? ""} ••${c.last4}`.replace(/\s+/g, " ")]));
  const all: LedgerRow[] = (tx.data ?? []).map((t) => ({
    id: t.id, date: t.date, description: t.description, amount: Number(t.amount), kind: t.kind,
    merchant: t.merchant ?? normaliseMerchant(t.description, t.kind),
    category: t.category, source: t.category_source, currency: t.currency, cardId: t.card_id,
    cardLabel: cardLabel.get(t.card_id) ?? "", sample: t.statements?.source === "sample",
  }));

  if (all.length === 0) {
    return (
      <div className="space-y-6">
        <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Ledger</h1><p className="mt-1 text-sm text-fg-2">Every transaction across your statements.</p></div>
        <section className="card space-y-4 text-center">
          <p className="text-muted">No transactions yet. Upload a statement to fill your ledger.</p>
          <Link href="/upload" className="btn">Upload statement</Link>
        </section>
      </div>
    );
  }

  const rows = filterTxns(all, filter);
  const s = summarise(rows);
  const needsWork = all.filter((t) => t.kind !== "payment" && (!t.category || t.source === "fallback")).length;
  const tiles = [
    ["Purchases", s.purchases], ["Refunds", s.refunds], ["Net spend", s.netSpend], ["Fees & interest", s.feesAndInterest],
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Ledger</h1><p className="mt-1 text-sm text-fg-2">Every transaction across your statements.</p></div>
        <SampleBadge show={rows.some((r) => r.sample)} />
      </div>
      {needsWork > 0 && <CategoriseButton count={needsWork} />}
      <Filters filter={filter} months={monthsOf(all)} cards={[...cardLabel].map(([id, label]) => ({ id, label }))} />

      <section aria-label="Totals for the filtered transactions" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([label, v]) => (
          <div key={label} className="card p-4">
            <div className="text-sm text-muted">{label}</div>
            <div className="text-lg font-semibold tabular-nums">{inr(v)}</div>
          </div>
        ))}
      </section>
      <p className="text-xs text-muted">Net spend = purchases + refunds. Payments, fees and interest are not counted as spend.</p>

      {rows.length === 0 ? (
        <p className="card text-center text-muted">No transactions match these filters.</p>
      ) : (
        <LedgerTable rows={rows} />
      )}
    </div>
  );
}
