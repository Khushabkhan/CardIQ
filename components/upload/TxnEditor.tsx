"use client";

import type { Txn } from "@/lib/parser";
import { NumField } from "./NumField";

const KINDS: Txn["kind"][] = ["purchase", "refund", "payment", "fee", "interest"];
type Row = Txn & { key: string };

type Props = { rows: Row[]; setRows: (rows: Row[]) => void };

export function TxnEditor({ rows, setRows }: Props) {
  const update = (i: number, patch: Partial<Txn>) =>
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <section className="card" aria-labelledby="txn-h">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="txn-h" className="font-medium">Transactions ({rows.length})</h2>
        <button
          type="button" className="btn-ghost text-sm"
          onClick={() => setRows([...rows, { key: crypto.randomUUID(), date: "", description: "", amount: 0, kind: "purchase" }])}
        >
          + Add row
        </button>
      </div>
      <p className="mb-3 text-sm text-muted">Positive = charge, negative = credit (payment or refund).</p>
      <div className="overflow-x-auto">
        <table className="t w-full min-w-[720px] text-sm">
          <thead className="text-left text-muted">
            <tr>
              <th className="p-1 font-normal">Date</th><th className="p-1 font-normal">Description</th>
              <th className="p-1 font-normal">Amount (₹)</th><th className="p-1 font-normal">Type</th>
              <th className="p-1 font-normal">Currency</th><th className="p-1"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t, i) => (
              <tr key={t.key} className="align-top">
                <td className="p-1 w-36">
                  <input aria-label={`Row ${i + 1} date`} type="date" className="input" value={t.date}
                    onChange={(e) => update(i, { date: e.target.value })} />
                </td>
                <td className="p-1">
                  <input aria-label={`Row ${i + 1} description`} className="input" value={t.description}
                    onChange={(e) => update(i, { description: e.target.value })} />
                </td>
                <td className="p-1 w-32">
                  <NumField id={`amt-${t.key}`} label={`Row ${i + 1} amount`} srOnlyLabel value={t.amount}
                    onChange={(v) => update(i, { amount: v ?? 0 })} />
                </td>
                <td className="p-1 w-32">
                  <select aria-label={`Row ${i + 1} type`} className="input" value={t.kind}
                    onChange={(e) => update(i, { kind: e.target.value as Txn["kind"] })}>
                    {KINDS.map((k) => <option key={k}>{k}</option>)}
                  </select>
                </td>
                <td className="p-1 w-20">
                  <input aria-label={`Row ${i + 1} currency`} className="input uppercase" maxLength={3}
                    placeholder="INR" value={t.currency ?? ""}
                    onChange={(e) => update(i, { currency: e.target.value.toUpperCase() || undefined })} />
                </td>
                <td className="p-1">
                  <button type="button" className="btn-ghost px-2" aria-label={`Remove row ${i + 1}`}
                    onClick={() => setRows(rows.filter((_, j) => j !== i))}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
