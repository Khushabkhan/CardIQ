import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { loadPaymentData } from "@/lib/data/payments";
import { paymentHistory, paymentMetrics, paymentStatus, type Status } from "@/lib/engine/payments";
import { inr, pct } from "@/lib/format";
import { todayIST } from "@/lib/date";
import { SampleBadge } from "@/components/SampleBadge";

const TONE: Record<Status["kind"], string> = {
  "on-time": "text-ok", late: "text-warn", unpaid: "text-danger", due: "text-fg", overdue: "text-danger",
};

export default async function PaymentsPage() {
  const { supabase } = await requireUser();
  const data = await loadPaymentData(supabase);
  if (!data) return <p role="alert" className="text-danger">Could not load your payments. Please refresh.</p>;
  if (!data.statements.length) {
    return (
      <div className="space-y-6">
        <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Payments</h1><p className="mt-1 text-sm text-fg-2">Due dates, payment status and payment habits.</p></div>
        <section className="card space-y-4 text-center">
          <p className="text-muted">No statements yet. Upload one to track due dates and payments.</p>
          <Link href="/upload" className="btn">Upload statement</Link>
        </section>
      </div>
    );
  }

  const today = todayIST();
  const history = paymentHistory(data.statements);
  const m = paymentMetrics(history);
  const label = (id: string) => data.cards.find((c) => c.id === id)?.label ?? "Card";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Payments</h1><p className="mt-1 text-sm text-fg-2">Due dates, payment status and payment habits.</p></div>
        <SampleBadge show={data.sample} />
      </div>

      <section aria-labelledby="now-h" className="space-y-3">
        <h2 id="now-h" className="text-lg font-medium">Latest statement per card</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {data.cards.map((c) => {
            const o = history.filter((h) => h.cardId === c.id).at(-1);
            if (!o) return null;
            const s = paymentStatus(o, today);
            return (
              <div key={c.id} className="card space-y-1">
                <p className="text-sm text-muted">{c.label}</p>
                <p className={`text-lg font-semibold ${TONE[s.kind]}`}>{s.text}</p>
                <p className="text-sm tabular-nums">Due {o.dueDate} · {inr(o.totalDue)} (minimum {inr(o.minDue)})</p>
                {o.utilisation != null && <p className="text-sm text-muted">Utilisation {pct(o.utilisation)} = {inr(o.totalDue)} ÷ credit limit</p>}
              </div>
            );
          })}
        </div>
        <p className="text-xs text-muted">As of {today}. Payment status comes from the payment rows on the following statement.</p>
      </section>

      <section aria-labelledby="m-h" className="grid gap-3 sm:grid-cols-2">
        <h2 id="m-h" className="sr-only">Payment metrics</h2>
        <div className="card">
          <p className="text-sm text-muted">On-time rate</p>
          <p className="text-xl font-semibold">{m.onTimeRate == null ? "—" : pct(m.onTimeRate, 0)}</p>
          <p className="text-xs text-muted">{m.onTime} paid by due date ÷ {m.known} statements with a known outcome. On time = at least the minimum paid by the due date.</p>
        </div>
        <div className="card">
          <p className="text-sm text-muted">Full-payment rate</p>
          <p className="text-xl font-semibold">{m.fullRate == null ? "—" : pct(m.fullRate, 0)}</p>
          <p className="text-xs text-muted">{m.full} paid in full ÷ {m.known} statements with a known outcome.</p>
        </div>
      </section>

      <section aria-labelledby="h-h" className="card space-y-3">
        <h2 id="h-h" className="text-lg font-medium">History</h2>
        <div className="overflow-x-auto">
          <table className="t w-full min-w-[760px] text-sm">
            <thead className="text-muted">
              <tr>
                {["Card", "Due date", "Total due", "Paid date", "Amount paid", "On time", "Late fee", "Interest"].map((h, i) => (
                  <th key={h} scope="col" className={`p-2 font-normal ${[2, 4, 6, 7].includes(i) ? "text-right" : "text-left"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...history].reverse().map((o) => (
                <tr key={o.statementId} className="border-t border-border tabular-nums">
                  <td className="p-2">{label(o.cardId)}</td>
                  <td className="p-2 whitespace-nowrap">{o.dueDate}</td>
                  <td className="p-2 text-right">{inr(o.totalDue)}</td>
                  <td className="p-2 whitespace-nowrap">{o.paidDate ?? "—"}</td>
                  <td className="p-2 text-right">{o.known ? inr(o.amountPaid) : "—"}</td>
                  <td className="p-2">{o.onTime == null ? <span className="text-muted">Not known yet</span> : o.onTime ? "Yes" : <span className="text-warn">No</span>}</td>
                  <td className="p-2 text-right">{o.known ? inr(o.lateFee) : "—"}</td>
                  <td className="p-2 text-right">{o.known ? inr(o.interest) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted">Late fee (with its GST) and interest are those charged on the following statement.</p>
      </section>
    </div>
  );
}
