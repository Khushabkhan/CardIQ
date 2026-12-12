import { inr, pct, pts } from "@/lib/format";
import type { EfficiencyRow, Leg } from "@/lib/engine/rewards";
import { monthShort } from "@/lib/engine/facts";
import { savePointValue } from "@/app/(app)/rewards/actions";

export function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

const th = "p-2 font-normal";
const num = "p-2 text-right tabular-nums whitespace-nowrap";

/** Per category: spend, best card and rate, what the card you used earns, difference, and the working. */
export function EfficiencyTable({ rows }: { rows: EfficiencyRow[] }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="text-muted">
          <tr>
            <th scope="col" className={`${th} text-left`}>Category</th>
            <th scope="col" className={`${th} text-right`}>Spend</th>
            <th scope="col" className={`${th} text-left`}>Best card</th>
            <th scope="col" className={`${th} text-right`}>Best rate</th>
            <th scope="col" className={`${th} text-right`}>Actual rate</th>
            <th scope="col" className={`${th} text-right`}>Difference</th>
          </tr>
        </thead>
        {rows.map((r) => (
          <tbody key={r.category} className="border-t border-border">
            <tr>
              <th scope="row" className="p-2 text-left font-normal">{r.category}</th>
              <td className={num}>{inr(r.spend)}</td>
              <td className="p-2">{r.bestCard ?? <span className="text-muted">No earning rule</span>}</td>
              <td className={num}>
                {r.bestCard ? <>{pts(r.bestRate)} pts/₹100</> : "—"}
                <span className="block text-xs text-muted">{pct(r.potentialPct, 2)} back · {inr(r.potentialValue)}</span>
              </td>
              <td className={num}>
                {r.actualPct == null ? <span className="text-muted">Card not linked</span> : <>{pct(r.actualPct, 2)} back</>}
                {r.actualValue != null && (
                  <span className="block text-xs text-muted">{r.actualCards.join(", ") || "—"} · {inr(r.actualValue)}</span>
                )}
              </td>
              <td className={num}>{r.difference == null ? "—" : inr(r.difference)}</td>
            </tr>
            <tr>
              <td colSpan={6} className="px-2 pb-2">
                <details className="text-xs text-muted">
                  <summary className="cursor-pointer">Show working</summary>
                  <div className="mt-1 grid gap-3 sm:grid-cols-2">
                    <Working title="Best owned card (with caps)" legs={r.bestLegs} />
                    {r.actualValue != null && <Working title="Card you used" legs={r.actualLegs} />}
                  </div>
                </details>
              </td>
            </tr>
          </tbody>
        ))}
      </table>
      <p className="mt-2 text-xs text-muted">
        Estimate from card rules. Statements only report total points, so &quot;actual rate&quot; uses the rules of the card each
        purchase was made on. Spend over a monthly cap moves to your next best card.
      </p>
    </div>
  );
}

function Working({ title, legs }: { title: string; legs: Leg[] }) {
  return (
    <div>
      <p className="font-medium text-fg">{title}</p>
      <ul className="mt-1 space-y-0.5">
        {legs.map((l, i) => (
          <li key={i} className="tabular-nums">
            {monthShort(l.month)}: {l.productKey ? (
              <>
                {inr(l.spend)} on {l.label} × {pts(l.rate)}/₹100 = {pts(l.points)} pts
                {l.capped && <> <strong className="text-orange-300">(cap reached)</strong></>} × {inr(l.pointValue)} = {inr(l.value)}
              </>
            ) : <>{inr(l.spend)} earns nothing (no earning rule on your cards) = {inr(0)}</>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PointValueForm({ k, label, value, custom }: { k: string; label: string; value: number | null; custom: boolean }) {
  const id = `pv-${k.replace(/\W+/g, "-")}`;
  return (
    <form action={savePointValue} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="key" value={k} />
      <div>
        <label htmlFor={id} className="label">{label}</label>
        <div className="flex items-center gap-1">
          <span aria-hidden className="text-muted">₹</span>
          <input id={id} name="value" type="number" inputMode="decimal" step="0.01" min="0.01" max="100"
            defaultValue={custom && value != null ? value : ""} placeholder={value != null ? String(value) : "Not set"}
            className="input w-28" aria-describedby={`${id}-h`} />
          <span className="text-sm text-muted">per point</span>
        </div>
        <p id={`${id}-h`} className="mt-1 text-xs text-muted">{custom ? "Your value" : value != null ? "Card default" : "Not set"}</p>
      </div>
      <button className="btn-ghost">Save</button>
    </form>
  );
}
