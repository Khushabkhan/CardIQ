import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import { SampleBadge } from "@/components/SampleBadge";

type Row = {
  id: string; statement_date: string; due_date: string; total_due: number;
  source: "sample" | "parsed"; reconciled: boolean;
  cards: { issuer: string; last4: string; product: string | null } | null;
};

export default async function Overview() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("statements")
    .select("id, statement_date, due_date, total_due, source, reconciled, cards(issuer, last4, product)")
    .order("statement_date", { ascending: false })
    .returns<Row[]>();

  if (error) {
    return <p role="alert" className="text-danger">Could not load your statements. Please refresh.</p>;
  }
  const rows = data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">Overview</h1>
        <SampleBadge show={rows.some((r) => r.source === "sample")} />
        {rows.length > 0 && <Link href="/upload" className="btn ml-auto">Upload statement</Link>}
      </div>

      {rows.length === 0 ? (
        <section className="card space-y-4 text-center">
          <h2 className="font-medium">No statements yet</h2>
          <p className="text-muted">
            Upload a credit card statement to see your spending, rewards and due dates.
          </p>
          <Link href="/upload" className="btn">Upload statement</Link>
        </section>
      ) : (
        <section className="card overflow-x-auto" aria-labelledby="st-h">
          <h2 id="st-h" className="mb-3 font-medium">Statements</h2>
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-muted">
              <tr>
                <th className="p-2 font-normal">Card</th>
                <th className="p-2 font-normal">Statement date</th>
                <th className="p-2 font-normal">Due date</th>
                <th className="p-2 text-right font-normal">Total due</th>
                <th className="p-2 font-normal">Checks</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="p-2">
                    {r.cards?.issuer} {r.cards?.product ?? ""} ••{r.cards?.last4}
                  </td>
                  <td className="p-2">{r.statement_date}</td>
                  <td className="p-2">{r.due_date}</td>
                  <td className="p-2 text-right tabular-nums">{inr(Number(r.total_due))}</td>
                  <td className="p-2 space-x-2">
                    {!r.reconciled && <span className="text-danger">Totals mismatch (confirmed)</span>}
                    <SampleBadge show={r.source === "sample"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
