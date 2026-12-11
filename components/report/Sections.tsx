import { inr, pct } from "@/lib/format";
import { monthLabel } from "@/lib/engine/facts";
import type { CostRow } from "@/lib/engine/costs";
import type { Recurring } from "@/lib/engine/recurring";

const th = "p-2 font-normal";
const num = "p-2 text-right tabular-nums";

export function CategoryBars({ shares }: { shares: { category: string; amount: number; share: number }[] }) {
  if (!shares.length) return <p className="text-muted">No spending this month.</p>;
  return (
    <ul className="space-y-3">
      {shares.map((s) => (
        <li key={s.category}>
          <div className="flex justify-between gap-2 text-sm">
            <span>{s.category}</span>
            <span className="tabular-nums text-muted">{inr(s.amount)} · {pct(s.share)}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-white/5" aria-hidden>
            <div className="h-2 rounded-full bg-[#0f9e8e]" style={{ width: `${Math.max(0, Math.min(1, s.share)) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function MerchantTable({ rows }: { rows: { merchant: string; amount: number; count: number }[] }) {
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-muted">
        <tr><th scope="col" className={th}>Merchant</th><th scope="col" className={`${th} text-right`}>Purchases</th><th scope="col" className={`${th} text-right`}>Net spend</th></tr>
      </thead>
      <tbody>
        {rows.map((m) => (
          <tr key={m.merchant} className="border-t border-border">
            <td className="p-2">{m.merchant}</td><td className={num}>{m.count}</td><td className={num}>{inr(m.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function RecurringTable({ rows }: { rows: Recurring[] }) {
  if (!rows.length) {
    return <p className="text-muted">No recurring charges found yet. We need the same merchant, a similar amount (±10%), for 3 or more months in a row.</p>;
  }
  const total = rows.reduce((a, r) => a + Math.round(r.yearly * 100), 0) / 100;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead className="text-left text-muted">
          <tr>
            <th scope="col" className={th}>Merchant</th><th scope="col" className={`${th} text-right`}>Typical amount</th>
            <th scope="col" className={th}>Months seen</th><th scope="col" className={`${th} text-right`}>Yearly cost (est.)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.merchant} className="border-t border-border">
              <td className="p-2">{r.merchant}{r.category && <span className="text-xs text-muted"> · {r.category}</span>}</td>
              <td className={num}>{inr(r.typical)}</td>
              <td className="p-2 text-muted">{r.months.length}: {monthLabel(r.months[0])} – {monthLabel(r.months.at(-1)!)}</td>
              <td className={num}>{inr(r.yearly)}</td>
            </tr>
          ))}
          <tr className="border-t border-border font-medium">
            <td className="p-2" colSpan={3}>Total</td><td className={num}>{inr(total)}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">Yearly cost = typical monthly amount × 12. An estimate.</p>
    </div>
  );
}

export function CostTable({ months, total }: { months: CostRow[]; total: CostRow }) {
  if (!months.length) return <p className="text-muted">No fees, interest or forex charges on your statements.</p>;
  const cols: [keyof CostRow, string][] = [
    ["fees", "Fees"], ["interest", "Interest"], ["forexMarkup", "Forex markup"], ["forexGst", "GST on markup"], ["total", "Total"],
  ];
  const row = (r: CostRow, label: string, bold = false) => (
    <tr key={label} className={`border-t border-border ${bold ? "font-medium" : ""}`}>
      <th scope="row" className="p-2 text-left font-normal">{label}</th>
      {cols.map(([k]) => <td key={k} className={num}>{inr(r[k] as number)}</td>)}
    </tr>
  );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] text-sm">
        <thead className="text-left text-muted">
          <tr><th scope="col" className={th}>Month</th>{cols.map(([k, l]) => <th key={k} scope="col" className={`${th} text-right`}>{l}</th>)}</tr>
        </thead>
        <tbody>
          {months.map((r) => row(r, monthLabel(r.month)))}
          {row(total, "Total", true)}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">
        Fees include late-payment fees and GST on fees and interest. Interest includes finance charges, counted in the month of the statement.
      </p>
    </div>
  );
}
