"use client";

import type { ParsedStatement } from "@/lib/parser";
import { NumField } from "./NumField";

type S = ParsedStatement;
type Props = {
  s: S;
  set: (patch: Partial<S>) => void;
  product: string;
  setProduct: (p: string) => void;
  products: string[];
};

function TextField(p: { id: string; label: string; value: string; onChange: (v: string) => void; type?: string; list?: string; maxLength?: number; inputMode?: "numeric" }) {
  return (
    <div>
      <label htmlFor={p.id} className="label">{p.label}</label>
      <input
        id={p.id} type={p.type ?? "text"} list={p.list} maxLength={p.maxLength} inputMode={p.inputMode}
        className="input" value={p.value} onChange={(e) => p.onChange(e.target.value)}
      />
    </div>
  );
}

export function SummaryEditor({ s, set, product, setProduct, products }: Props) {
  const r = s.rewards;
  const setR = (patch: Partial<S["rewards"]>) => set({ rewards: { ...r, ...patch } });

  return (
    <>
      <fieldset className="card grid gap-4 sm:grid-cols-3">
        <legend className="px-1 font-medium">Card and dates</legend>
        <TextField id="issuer" label="Issuer" value={s.issuer} onChange={(v) => set({ issuer: v })} />
        <TextField id="last4" label="Card last 4 digits" value={s.last4} maxLength={4} inputMode="numeric"
          onChange={(v) => set({ last4: v.replace(/\D/g, "") })} />
        <TextField id="product" label="Card product (links reward rules)" value={product} list="products" onChange={setProduct} />
        <datalist id="products">{products.map((p) => <option key={p} value={p} />)}</datalist>
        <TextField id="sdate" type="date" label="Statement date" value={s.statementDate} onChange={(v) => set({ statementDate: v })} />
        <TextField id="ddate" type="date" label="Due date" value={s.dueDate} onChange={(v) => set({ dueDate: v })} />
      </fieldset>

      <fieldset className="card grid gap-4 sm:grid-cols-3">
        <legend className="px-1 font-medium">Amounts (₹)</legend>
        <NumField id="opening" label="Opening balance" value={s.opening} onChange={(v) => set({ opening: v ?? 0 })} />
        <NumField id="finance" label="Finance charges" value={s.finance} onChange={(v) => set({ finance: v ?? 0 })} />
        <NumField id="total" label="Total due" value={s.totalDue} onChange={(v) => set({ totalDue: v ?? 0 })} />
        <NumField id="min" label="Minimum due" value={s.minDue} onChange={(v) => set({ minDue: v ?? 0 })} />
        <NumField id="limit" label="Credit limit" nullable value={s.creditLimit} onChange={(v) => set({ creditLimit: v })} />
      </fieldset>

      <fieldset className="card grid gap-4 sm:grid-cols-3">
        <legend className="px-1 font-medium">Reward points</legend>
        <NumField id="r-open" label="Opening" value={r.opening} onChange={(v) => setR({ opening: v ?? 0 })} />
        <NumField id="r-earn" label="Earned" value={r.earned} onChange={(v) => setR({ earned: v ?? 0 })} />
        <NumField id="r-red" label="Redeemed" value={r.redeemed} onChange={(v) => setR({ redeemed: v ?? 0 })} />
        <NumField id="r-exp" label="Expired" nullable value={r.expired} onChange={(v) => setR({ expired: v })} />
        <NumField id="r-close" label="Closing" value={r.closing} onChange={(v) => setR({ closing: v ?? 0 })} />
        <div>
          <label htmlFor="r-soon" className="label">Expiring soon</label>
          <input id="r-soon" className="input" placeholder="Not on statement" value={r.expiringSoon ?? ""}
            onChange={(e) => setR({ expiringSoon: e.target.value.trim() ? e.target.value : null })} />
        </div>
      </fieldset>
    </>
  );
}
