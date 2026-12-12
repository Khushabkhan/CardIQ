"use client";

import { useState } from "react";
import { inr, pts } from "@/lib/format";
import { forexOf, isUnverified, productUnverified, type Product } from "@/lib/engine/rewards";
import { addProduct, removeProduct } from "@/app/(app)/cards/actions";
import { UnverifiedBadge } from "@/components/rewards/UnverifiedBadge";

export type CatalogGroup = { title: string; products: Product[] };

const NOT_CONFIRMED = <span className="text-orange-300">Not confirmed</span>;

export function CardCatalog({ groups, owned }: { groups: CatalogGroup[]; owned: string[] }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = groups
    .map((g) => ({ ...g, products: g.products.filter((p) => `${p.issuer} ${p.product}`.toLowerCase().includes(needle)) }))
    .filter((g) => g.products.length);

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="card-search" className="label">Search cards</label>
        <input id="card-search" type="search" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. Millennia, Axis, Amazon" className="input w-full sm:max-w-sm" />
      </div>
      {!shown.length && <p className="text-muted">No cards match &ldquo;{q}&rdquo;.</p>}
      {shown.map((g) => (
        <section key={g.title} aria-label={g.title} className="space-y-2">
          <h3 className="text-sm font-medium text-muted">{g.title}</h3>
          <ul className="space-y-2">
            {g.products.map((p) => <CardRow key={p.key} p={p} owned={owned.includes(p.key)} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function CardRow({ p, owned }: { p: Product; owned: boolean }) {
  const forex = forexOf(p);
  const fee = p.rules.find((r) => r.annualFee != null)?.annualFee ?? null;
  return (
    <li className={`rounded-lg border p-3 ${owned ? "border-accent/60" : "border-border"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-medium">{p.product}</p>
          <p className="text-xs text-muted">{p.issuer}</p>
        </div>
        <UnverifiedBadge show={productUnverified(p)} />
        <form action={owned ? removeProduct : addProduct}>
          <input type="hidden" name="key" value={p.key} />
          <button className={owned ? "btn-ghost" : "btn"} aria-label={`${owned ? "Remove" : "Add"} ${p.product}`}>
            {owned ? "Remove" : "Add"}
          </button>
        </form>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted">Rules ({p.rules.length})</summary>
        <p className="mt-2 text-xs text-muted">
          Forex markup: {forex == null ? NOT_CONFIRMED : `${forex}%`} · Annual fee: {fee == null ? NOT_CONFIRMED : inr(fee)}
          {" "}· Point value: {inr(p.pointValue)}
        </p>
        <ul className="mt-2 divide-y divide-border">
          {p.rules.map((r, i) => (
            <li key={i} className="space-y-0.5 py-2">
              <p>
                <span className="font-medium">{r.category === "default" ? "Everything else" : r.category}</span>
                {" "}· {pts(r.rate)} pts/₹100
                {" "}· {r.cap == null ? "no cap" : `cap ${pts(r.cap)} pts/month${r.capGroup ? ` (shared: ${r.capGroup})` : ""}`}
              </p>
              {r.notes && <p className="text-xs text-muted">{r.notes}</p>}
              <p className="text-xs text-muted">
                {isUnverified(r) ? <span className="text-orange-300">Unverified</span> : `Verified ${r.verifiedOn}`}
                {r.sourceUrl && <> · <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-accent underline">Source</a></>}
              </p>
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}
