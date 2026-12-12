import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { loadReportData } from "@/lib/data/report";
import { categoryShares, monthOf, spendByMonth, topMerchants } from "@/lib/engine/spend";
import { findRecurring } from "@/lib/engine/recurring";
import { splitRecurring } from "@/lib/engine/recurring-split";
import { cardCosts } from "@/lib/engine/costs";
import { buildFacts, monthLabel, monthShort } from "@/lib/engine/facts";
import { inr, pct } from "@/lib/format";
import { SampleBadge } from "@/components/SampleBadge";
import { SpendChart, type ChartRow } from "@/components/report/SpendChart";
import { Narrative, NarrativeSkeleton } from "@/components/report/Narrative";
import { CategoryBars, CostTable, MerchantTable, RecurringTable } from "@/components/report/Sections";

export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const { month: m } = await searchParams;
  const { supabase } = await requireUser();
  const data = await loadReportData(supabase);
  if (!data) return <p role="alert" className="text-danger">Could not load your report. Please refresh.</p>;

  const months = spendByMonth(data.txns);
  if (!months.length) {
    return (
      <div className="space-y-6">
        <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Spending report</h1><p className="mt-1 text-sm text-fg-2">Monthly spending, categories and recurring charges.</p></div>
        <section className="card space-y-4 text-center">
          <p className="text-muted">No spending yet. Upload a statement to see your report.</p>
          <Link href="/upload" className="btn">Upload statement</Link>
        </section>
      </div>
    );
  }

  const selected = months.find((x) => x.month === m) ?? months.at(-1)!;
  const monthTxns = data.txns.filter((t) => monthOf(t.date) === selected.month);
  const shares = categoryShares(monthTxns);
  const recurring = findRecurring(data.txns);
  const recurringSplit = splitRecurring(recurring);
  const costs = cardCosts(data.txns, data.statements);
  const monthCost = costs.months.find((c) => c.month === selected.month);
  const facts = buildFacts({
    month: selected, shares, recurring, costs: monthCost,
    cardCount: Object.keys(selected.byCard).length,
  });

  const series = [...new Map(data.cards.map((c) => [c.key, c])).values()];
  const keyOf = new Map(data.cards.map((c) => [c.id, c.key]));
  const rows: ChartRow[] = months.map((x) => {
    const r: ChartRow = { label: monthShort(x.month), month: x.month };
    for (const s of series) r[s.key] = 0;
    for (const [card, v] of Object.entries(x.byCard)) {
      const k = keyOf.get(card) ?? "other";
      r[k] = Math.round(((r[k] as number ?? 0) + v) * 100) / 100;
    }
    return r;
  });

  const tiles: [string, string][] = [
    ["Net spend", inr(selected.total)],
    ["vs previous month", selected.change === null ? "—" : `${selected.change > 0 ? "+" : ""}${pct(selected.change)}`],
    ["Refunds netted", inr(-selected.refunds)],
    ["Card costs", inr(monthCost?.total ?? 0)],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Spending report</h1><p className="mt-1 text-sm text-fg-2">Monthly spending, categories and recurring charges.</p></div>
        <SampleBadge show={data.sample} />
        <form method="get" className="flex w-full items-end gap-2 sm:ml-auto sm:w-auto">
          <div>
            <label htmlFor="month" className="label">Month</label>
            <select id="month" name="month" defaultValue={selected.month} className="input">
              {[...months].reverse().map((x) => <option key={x.month} value={x.month}>{monthLabel(x.month)}</option>)}
            </select>
          </div>
          <button className="btn-ghost">Show</button>
        </form>
      </div>

      <Suspense key={selected.month} fallback={<NarrativeSkeleton />}>
        <Narrative facts={facts} />
      </Suspense>

      <section aria-labelledby="ov-h" className="space-y-4">
        <h2 id="ov-h" className="text-lg font-medium">Overview · {monthLabel(selected.month)}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map(([label, value]) => (
            <div key={label} className="card p-4">
              <div className="text-sm text-muted">{label}</div>
              <div className="text-lg font-semibold tabular-nums">{value}</div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3 className="mb-2 text-sm text-muted">Net spend by month and card</h3>
          <SpendChart rows={rows} series={series} />
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-muted">Show as table</summary>
            <table className="t mt-2 w-full">
              <thead className="text-left text-muted">
                <tr>
                  <th scope="col" className="p-2 font-normal">Month</th>
                  {series.map((s) => <th key={s.key} scope="col" className="p-2 text-right font-normal">{s.label}</th>)}
                  <th scope="col" className="p-2 text-right font-normal">Total</th>
                  <th scope="col" className="p-2 text-right font-normal">Change</th>
                </tr>
              </thead>
              <tbody>
                {months.map((x, i) => (
                  <tr key={x.month} className="border-t border-border">
                    <th scope="row" className="p-2 text-left font-normal">{monthLabel(x.month)}</th>
                    {series.map((s) => <td key={s.key} className="p-2 text-right tabular-nums">{inr(rows[i][s.key] as number)}</td>)}
                    <td className="p-2 text-right tabular-nums">{inr(x.total)}</td>
                    <td className="p-2 text-right tabular-nums">{x.change === null ? "—" : pct(x.change)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          <p className="mt-2 text-xs text-muted">Net spend = purchases minus refunds. Payments, fees and interest are excluded.</p>
        </div>
      </section>

      <section aria-labelledby="cat-h" className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 id="cat-h" className="mb-3 text-lg font-medium">Categories · {monthLabel(selected.month)}</h2>
          <CategoryBars shares={shares} />
        </div>
        <div className="card">
          <h2 className="mb-3 text-lg font-medium">Top merchants · {monthLabel(selected.month)}</h2>
          <MerchantTable rows={topMerchants(monthTxns)} />
        </div>
      </section>

      <section aria-labelledby="rec-h" className="space-y-3">
        <div>
          <h2 id="rec-h" className="text-lg font-medium">Recurring charges</h2>
          <p className="text-xs text-muted">
            Same merchant, amount within ±10%, 3 or more months in a row. Yearly = typical monthly amount × 12 (an estimate).
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card">
            <h3 className="mb-2 font-medium">Subscriptions</h3>
            <RecurringTable rows={recurringSplit.subscriptions} empty="No recurring subscriptions found." />
          </div>
          <div className="card">
            <h3 className="mb-2 font-medium">Regular habits</h3>
            <RecurringTable rows={recurringSplit.habits} empty="No other regular spending found." />
          </div>
        </div>
      </section>

      <section aria-labelledby="cost-h" className="card space-y-3">
        <div>
          <h2 id="cost-h" className="text-lg font-medium">Cost of using your cards</h2>
          <p className="text-xs text-muted">
            Grouped by month like the rest of this report: fees and GST by the date they were charged.
            Finance charges (interest) have no transaction date, so they are grouped by <strong className="font-medium text-fg">statement date</strong>.
          </p>
        </div>
        <CostTable months={costs.months} total={costs.total} />
      </section>
    </div>
  );
}
