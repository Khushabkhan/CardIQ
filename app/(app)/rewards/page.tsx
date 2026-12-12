import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { cardPvKey, loadRewardsData } from "@/lib/data/rewards";
import { earnedValue, pointsToRupees, productUnverified, rewardEfficiency, withAdjusted } from "@/lib/engine/rewards";
import { inr, pts } from "@/lib/format";
import { SampleBadge } from "@/components/SampleBadge";
import { UnverifiedBadge } from "@/components/rewards/UnverifiedBadge";
import { EfficiencyTable, PointValueForm, Tile } from "@/components/rewards/Sections";

const MESSAGES: Record<string, [string, boolean]> = {
  pv: ["Point value saved.", false],
  pv_err: ["Enter a point value above ₹0 and up to ₹100, or leave it empty to use the card's default.", true],
  save: ["Could not save. Please try again.", true],
};

export default async function RewardsPage({ searchParams }: PageProps<"/rewards">) {
  const { saved, error } = await searchParams;
  const { supabase } = await requireUser();
  const data = await loadRewardsData(supabase);
  if (!data) return <p role="alert" className="text-danger">Could not load your rewards. Please refresh.</p>;
  const msg = MESSAGES[error === "pv" ? "pv_err" : String(error ?? saved ?? "")];

  if (!data.cards.length && !data.ownedProducts.length) {
    return (
      <div className="space-y-6">
        <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Rewards</h1><p className="mt-1 text-sm text-fg-2">Points by card, their value, and what you may have left on the table.</p></div>
        <section className="card space-y-4 text-center">
          <p className="text-muted">No cards yet. Upload a statement, or tell us which cards you hold.</p>
          <div className="flex justify-center gap-2">
            <Link href="/upload" className="btn">Upload statement</Link>
            <Link href="/cards" className="btn-ghost">My cards</Link>
          </div>
        </section>
      </div>
    );
  }

  const cardProduct = Object.fromEntries(data.cards.map((c) => [c.id, c.product]));
  const eff = rewardEfficiency(data.txns, data.ownedProducts, cardProduct);
  const pvOf = (id: string) => data.cards.find((c) => c.id === id)?.pointValue ?? null;
  const actual = earnedValue(data.rewardRows, pvOf);
  const left = actual == null ? null : Math.round((eff.potential - actual) * 100) / 100;
  const unverified = [...data.ownedProducts, ...data.cards.flatMap((c) => (c.product ? [c.product] : []))].some(productUnverified);
  const unlinked = data.cards.filter((c) => !c.product);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Rewards</h1><p className="mt-1 text-sm text-fg-2">Points by card, their value, and what you may have left on the table.</p></div>
        <SampleBadge show={data.sample} />
        <UnverifiedBadge show={unverified} />
      </div>
      {msg && <p role={msg[1] ? "alert" : "status"} className={msg[1] ? "text-danger" : "text-accent"}>{msg[0]}</p>}

      <section aria-labelledby="pts-h" className="space-y-4">
        <h2 id="pts-h" className="text-lg font-medium">Points by card</h2>
        {!data.cards.length && <p className="text-muted">Upload a statement to see your points.</p>}
        {data.cards.map((c) => {
          const rows = data.rewardRows.filter((r) => r.cardId === c.id).map(withAdjusted);
          const last = rows.at(-1);
          return (
            <div key={c.id} className="card space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-medium">{c.label}</h3>
                {last && (
                  <p className="text-sm">
                    {c.pointValue == null ? (
                      <span className="text-muted">Set a point value below to see the rupee value.</span>
                    ) : (
                      <>
                        <span className="text-muted">Est. value </span>
                        <strong className="tabular-nums">{inr(pointsToRupees(last.closing, c.pointValue))}</strong>
                        <span className="text-muted"> = {pts(last.closing)} pts × {inr(c.pointValue)}</span>
                      </>
                    )}
                  </p>
                )}
              </div>
              {!rows.length ? <p className="text-muted">No reward summary on this card&apos;s statements.</p> : (
                <div className="overflow-x-auto">
                  <table className="t w-full min-w-[760px] text-sm">
                    <thead className="text-muted">
                      <tr>
                        {["Statement", "Opening", "Earned", "Redeemed", "Adjusted", "Expired", "Closing"].map((h, i) => (
                          <th key={h} scope="col" className={`p-2 font-normal ${i ? "text-right" : "text-left"}`}>{h}</th>
                        ))}
                        <th scope="col" className="p-2 text-left font-normal">Expiring soon</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.statementDate} className="border-t border-border">
                          <th scope="row" className="p-2 text-left font-normal whitespace-nowrap">{r.statementDate}</th>
                          {[r.opening, r.earned, -r.redeemed, r.adjusted].map((v, i) => (
                            <td key={i} className="p-2 text-right tabular-nums">{v ? pts(v) : "0"}</td>
                          ))}
                          <td className="p-2 text-right tabular-nums">
                            {r.expired == null ? <span className="text-muted">Not shown</span> : r.expired ? pts(-r.expired) : "0"}
                          </td>
                          <td className="p-2 text-right font-medium tabular-nums">{pts(r.closing)}</td>
                          <td className="p-2">{r.expiringSoon ?? <span className="text-muted">Not shown on your statement</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-2 text-xs text-muted">
                    Adjusted = closing − (opening + earned − redeemed − expired): anything the statement&apos;s summary doesn&apos;t explain.
                  </p>
                </div>
              )}
              <p className="text-xs text-muted">
                {c.product ? <>Rules: {c.product.product}{c.pvSource === "product" && " (point value from the product)"}.</> :
                  <>Not linked to a product. <Link href="/cards" className="text-accent underline">Link it in My cards</Link>.</>}
              </p>
            </div>
          );
        })}
      </section>

      <section aria-labelledby="eff-h" className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <h2 id="eff-h" className="text-lg font-medium">Reward efficiency</h2>
          <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">Estimate</span>
          <UnverifiedBadge show={unverified} />
        </div>
        {unverified && (
          <p role="note" className="notice-orange">
            Unverified rules: these figures use card rules that have not been checked against the issuer. Treat them as placeholders.
          </p>
        )}
        {!data.ownedProducts.length ? (
          <div className="card space-y-3">
            <p className="text-muted">Tell us which cards you hold to see what your spending could have earned.</p>
            <Link href="/cards" className="btn">Choose my cards</Link>
          </div>
        ) : !eff.rows.length ? (
          <p className="card text-muted">No spending yet. Upload a statement to compare.</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Tile label="Potential (best card per category)" value={inr(eff.potential)} />
              <Tile label="Earned (from your statements)" value={actual == null ? "—" : inr(actual)}
                note={actual == null ? "Set point values for every card" : undefined} />
              <Tile label="Left on the table (estimate)" value={left == null ? "—" : inr(Math.max(0, left))}
                note={left != null && left < 0 ? "Your statements show more than this estimate" : undefined} />
            </div>
            <p className="text-sm text-muted">
              Working: {inr(eff.potential)} potential − {actual == null ? "earned value unknown" : `${inr(actual)} earned`}
              {left != null && <> = {inr(left)}</>}.
              {eff.actualEstimate != null && <> By your linked cards&apos; rules you&apos;d expect to have earned {inr(eff.actualEstimate)}.</>}
              {" "}Covers all uploaded statements; caps applied per calendar month.
            </p>
            <EfficiencyTable rows={eff.rows} />
          </>
        )}
      </section>

      <section id="point-values" aria-labelledby="pv-h" className="card space-y-4">
        <div>
          <h2 id="pv-h" className="text-lg font-medium">Point values (your assumptions)</h2>
          <p className="text-sm text-muted">What one point is worth to you in rupees. Leave empty to use the card&apos;s default.</p>
        </div>
        {[...data.ownedProducts.map((p) => ({ key: p.key, label: p.product, value: p.pointValue, custom: p.key in data.overrides })),
          ...unlinked.map((c) => ({ key: cardPvKey(c.id), label: c.label, value: c.pointValue, custom: c.pvSource === "card" }))]
          .map(({ key, ...x }) => <PointValueForm key={key} k={key} {...x} />)}
        {!data.ownedProducts.length && !unlinked.length && <p className="text-muted">No cards to set.</p>}
      </section>
    </div>
  );
}
