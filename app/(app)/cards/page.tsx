import { requireUser } from "@/lib/supabase/server";
import { loadRewardsData } from "@/lib/data/rewards";
import { isUnverified, productUnverified, type Product } from "@/lib/engine/rewards";
import { inr, pts } from "@/lib/format";
import { UnverifiedBadge } from "@/components/rewards/UnverifiedBadge";
import { linkCard, setOwnedProducts } from "./actions";

const MESSAGES: Record<string, [string, boolean]> = {
  owned: ["Saved your cards.", false],
  link: ["Linked.", false],
  save: ["Could not save. Please try again.", true],
  link_err: ["Could not link that card. Please try again.", true],
};

export default async function MyCardsPage({ searchParams }: PageProps<"/cards">) {
  const { saved, error } = await searchParams;
  const { supabase } = await requireUser();
  const data = await loadRewardsData(supabase);
  if (!data) return <p role="alert" className="text-danger">Could not load your cards. Please refresh.</p>;

  const ownedKeys = new Set(data.ownedRows.map((o) => o.key));
  const msg = MESSAGES[typeof error === "string" ? (error === "link" ? "link_err" : error) : String(saved ?? "")];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">My cards</h1>
        <p className="text-muted">Tick the card products you hold. Reward efficiency compares your spend across these.</p>
      </div>
      {msg && <p role={msg[1] ? "alert" : "status"} className={msg[1] ? "text-danger" : "text-accent"}>{msg[0]}</p>}

      <section aria-labelledby="own-h" className="card space-y-4">
        <h2 id="own-h" className="text-lg font-medium">Card products you own</h2>
        {!data.products.length ? (
          <p className="text-muted">No card products are available yet.</p>
        ) : (
          <form action={setOwnedProducts} className="space-y-4">
            <fieldset className="space-y-3">
              <legend className="sr-only">Card products</legend>
              {data.products.map((p) => (
                <ProductOption key={p.key} p={p} checked={ownedKeys.has(p.key)} />
              ))}
            </fieldset>
            <button className="btn">Save my cards</button>
          </form>
        )}
      </section>

      <section aria-labelledby="link-h" className="card space-y-4">
        <div>
          <h2 id="link-h" className="text-lg font-medium">Uploaded cards</h2>
          <p className="text-sm text-muted">Link each uploaded card to a product you own so its statements use that product&apos;s rules.</p>
        </div>
        {!data.cards.length ? (
          <p className="text-muted">No uploaded statements yet.</p>
        ) : !data.ownedRows.length ? (
          <p className="text-muted">Tick at least one product above first.</p>
        ) : (
          <ul className="space-y-3">
            {data.cards.map((c) => (
              <li key={c.id}>
                <form action={linkCard} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="cardId" value={c.id} />
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`link-${c.id}`} className="label">{c.issuer} ••{c.last4}</label>
                    <select id={`link-${c.id}`} name="ownedProductId" defaultValue={c.ownedProductId ?? ""} className="input w-full">
                      <option value="">Not linked</option>
                      {data.ownedRows.map((o) => <option key={o.id} value={o.id}>{o.key.replace("|", " · ")}</option>)}
                    </select>
                  </div>
                  <button className="btn-ghost">Save link</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ProductOption({ p, checked }: { p: Product; checked: boolean }) {
  const id = `p-${p.key.replace(/\W+/g, "-")}`;
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <input id={id} type="checkbox" name="product" value={p.key} defaultChecked={checked} className="size-4 accent-accent" />
        <label htmlFor={id} className="font-medium">{p.product}</label>
        <span className="text-xs text-muted">{p.issuer}</span>
        <UnverifiedBadge show={productUnverified(p)} />
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted">Earning rules</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[520px]">
            <thead className="text-left text-muted">
              <tr>
                <th scope="col" className="p-1.5 font-normal">Category</th>
                <th scope="col" className="p-1.5 text-right font-normal">Points / ₹100</th>
                <th scope="col" className="p-1.5 text-right font-normal">Monthly cap</th>
                <th scope="col" className="p-1.5 text-right font-normal">Point value</th>
                <th scope="col" className="p-1.5 font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {p.rules.map((r, i) => (
                <tr key={`${r.category}-${i}`} className="border-t border-border">
                  <td className="p-1.5">{r.category === "default" ? "Everything else" : r.category}</td>
                  <td className="p-1.5 text-right tabular-nums">{pts(r.rate)}</td>
                  <td className="p-1.5 text-right tabular-nums">{r.cap == null ? "None" : `${pts(r.cap)} pts`}</td>
                  <td className="p-1.5 text-right tabular-nums">{inr(r.pointValue)}</td>
                  <td className="p-1.5 text-muted">{isUnverified(r) ? "To be verified" : `Verified ${r.verifiedOn}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
