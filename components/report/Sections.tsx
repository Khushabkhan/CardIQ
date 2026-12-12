import { inr, pct } from "@/lib/format";
import { monthShort } from "@/lib/engine/facts";
import { COST_LINES, type CostRow } from "@/lib/engine/costs";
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
          <div className="mt-1 h-2 rounded-full bg-hover" aria-hidden>
            <div className="h-2 rounded-full bg-[var(--chart-1)]" style={{ width: `${Math.max(0, Math.min(1, s.share)) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function MerchantTable({ rows }: { rows: { merchant: string; amount: number; count: number }[] }) {
  return (
    <table className="t w-full text-sm">
      <thead className="text-left text-muted">
        <tr><th scope="col" className={th}>Merchant</th><th scope="col" className={`${th} text-right`}>Purchases</th><th scope="col" className={`${th} whitespace-nowrap text-right`}>Net spend</th></tr>
      </thead>
      <tbody>
        {rows.map((m) => (
          <tr key={m.merchant} className="border-t border-border">
            <td className="p-2">{m.merchant}</td><td className={num}>{m.count}</td><td className={`${num} whitespace-nowrap`}>{inr(m.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function RecurringTable({ rows, empty }: { rows: Recurring[]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-muted">{empty}</p>;
  const total = rows.reduce((a, r) => a + Math.round(r.yearly * 100), 0) / 100;
  return (
    <div className="overflow-x-auto">
      <table className="t w-full min-w-[480px] text-sm">
        <thead className="text-left text-muted">
          <tr>
            <th scope="col" className={th}>Merchant</th><th scope="col" className={`${th} text-right`}>Typical / month</th>
            <th scope="col" className={th}>Months seen</th><th scope="col" className={`${th} text-right`}>Yearly (est.)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.merchant} className="border-t border-border">
              <td className="p-2">{r.merchant}{r.category && <span className="block text-xs text-muted">{r.category}</span>}</td>
              <td className={num}>{inr(r.typical)}</td>
              <td className="p-2 text-muted">{r.months.length} · {monthShort(r.months[0])} – {monthShort(r.months.at(-1)!)}</td>
              <td className={num}>{inr(r.yearly)}</td>
            </tr>
          ))}
          <tr className="border-t border-border font-medium">
            <td className="p-2" colSpan={3}>Total</td><td className={num}>{inr(total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Line-by-line: one row per cost item, one column per month, plus a total column. */
export function CostTable({ months, total }: { months: CostRow[]; total: CostRow }) {
  if (!months.length) return <p className="text-muted">No fees, interest or forex charges on your statements.</p>;
  const lines = COST_LINES.filter(([k]) => total[k] !== 0);
  const cell = "p-2 text-right tabular-nums whitespace-nowrap";
  const stick = "sticky left-0 bg-surface";
  return (
    <div className="overflow-x-auto">
      <table className="t w-full text-sm">
        <thead className="text-muted">
          <tr>
            <th scope="col" className={`${th} ${stick} text-left`}>Item</th>
            {months.map((m) => <th key={m.month} scope="col" className={`${th} text-right whitespace-nowrap`}>{monthShort(m.month)}</th>)}
            <th scope="col" className={`${th} text-right`}>Total</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(([k, label]) => (
            <tr key={k} className="border-t border-border">
              <th scope="row" className={`${th} ${stick} text-left`}>{label}</th>
              {months.map((m) => <td key={m.month} className={cell}>{m[k] ? inr(m[k]) : "—"}</td>)}
              <td className={`${cell} font-medium`}>{inr(total[k])}</td>
            </tr>
          ))}
          <tr className="border-t border-border font-medium">
            <th scope="row" className={`p-2 text-left ${stick}`}>Total</th>
            {months.map((m) => <td key={m.month} className={cell}>{inr(m.total)}</td>)}
            <td className={cell}>{inr(total.total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
