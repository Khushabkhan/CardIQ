import { inr } from "@/lib/format";
import type { CategorySource } from "@/lib/engine/categories";
import type { LedgerTxn } from "@/lib/engine/ledger";
import { SampleBadge } from "@/components/SampleBadge";
import { CategorySelect } from "./CategorySelect";

export type LedgerRow = LedgerTxn & {
  description: string; currency: string | null; source: CategorySource | null;
  cardLabel: string; sample: boolean;
};

const KIND_LABEL: Record<LedgerTxn["kind"], string> = {
  purchase: "", refund: "Refund", payment: "Payment", fee: "Fee", interest: "Interest",
};

export function LedgerTable({ rows }: { rows: LedgerRow[] }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full min-w-[760px] text-sm">
        <caption className="sr-only">Transactions</caption>
        <thead className="text-left text-muted">
          <tr>
            <th scope="col" className="p-3 font-normal">Date</th>
            <th scope="col" className="p-3 font-normal">Merchant</th>
            <th scope="col" className="p-3 font-normal">Card</th>
            <th scope="col" className="p-3 text-right font-normal">Amount</th>
            <th scope="col" className="p-3 font-normal">Category</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id} className="border-t border-border align-top">
              <td className="whitespace-nowrap p-3">{t.date}</td>
              <td className="p-3">
                <div className="font-medium">{t.merchant}</div>
                <div className="text-xs text-muted">{t.description}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {KIND_LABEL[t.kind] && (
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-xs">{KIND_LABEL[t.kind]}</span>
                  )}
                  {t.currency && <span className="rounded bg-white/10 px-1.5 py-0.5 text-xs">{t.currency}</span>}
                  <SampleBadge show={t.sample} />
                </div>
              </td>
              <td className="whitespace-nowrap p-3 text-muted">{t.cardLabel}</td>
              <td className={`whitespace-nowrap p-3 text-right tabular-nums ${t.amount < 0 ? "text-accent" : ""}`}>
                {inr(t.amount)}
              </td>
              <td className="w-52 p-3">
                {t.kind === "payment" ? (
                  <span className="text-muted">—</span>
                ) : (
                  <CategorySelect txnId={t.id} merchant={t.merchant} category={t.category} source={t.source} />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
