"use client";

import { useState, useTransition } from "react";
import { CATEGORIES } from "@/lib/engine/categories";
import { inr, pts } from "@/lib/format";
import type { Interpretation } from "@/lib/ai/purchase";
import { advise, interpret, type AdviceResult } from "@/app/(app)/advisor/actions";
import { UnverifiedBadge } from "@/components/rewards/UnverifiedBadge";

const SPEND = CATEGORIES.filter((c) => c !== "Fees & Interest");

export function Advisor() {
  const [text, setText] = useState("");
  const [form, setForm] = useState<Interpretation | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [result, setResult] = useState<AdviceResult | null>(null);
  const [pending, start] = useTransition();

  const read = () => start(async () => {
    setResult(null);
    const r = await interpret(text);
    if ("error" in r) { setNote(r.error); return; }
    setForm(r.value);
    setNote(r.status === "ok" ? "Check what we understood, then rank your cards."
      : "AI is unavailable, so please fill in the details yourself.");
  });
  const rank = () => form && start(async () => {
    setResult(await advise({ amount: form.amount ?? 0, category: form.category, merchant: form.merchant, international: form.international }));
  });

  return (
    <div className="space-y-6">
      <form className="card space-y-3" onSubmit={(e) => { e.preventDefault(); read(); }}>
        <label htmlFor="q" className="label">What are you buying?</label>
        <div className="flex flex-wrap gap-2">
          <input id="q" value={text} onChange={(e) => setText(e.target.value)} maxLength={300}
            placeholder="₹80,000 laptop on Amazon" className="input min-w-0 flex-1 basis-full sm:basis-auto" />
          <button className="btn" disabled={pending || !text.trim()}>{pending && !form ? "Reading…" : "Read"}</button>
          <button type="button" className="btn-ghost" onClick={() => { setForm({ amount: null, category: "Other", merchant: "", international: false }); setNote("Fill in the details."); }}>
            Enter manually
          </button>
        </div>
      </form>

      {note && <p role="status" className="text-sm text-muted">{note}</p>}

      {form && (
        <form className="card grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); rank(); }}>
          <h2 className="font-medium sm:col-span-2">Confirm the purchase</h2>
          <div>
            <label htmlFor="amt" className="label">Amount (₹)</label>
            <input id="amt" type="number" min="1" step="0.01" required className="input w-full" value={form.amount ?? ""}
              onChange={(e) => setForm({ ...form, amount: e.target.value ? Number(e.target.value) : null })} />
          </div>
          <div>
            <label htmlFor="cat" className="label">Category</label>
            <select id="cat" className="input w-full" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {SPEND.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="mer" className="label">Merchant (optional)</label>
            <input id="mer" className="input w-full" value={form.merchant} maxLength={80}
              onChange={(e) => setForm({ ...form, merchant: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 self-end pb-2">
            <input type="checkbox" className="size-4 accent-accent" checked={form.international}
              onChange={(e) => setForm({ ...form, international: e.target.checked })} />
            International purchase (forex markup applies)
          </label>
          <button className="btn sm:col-span-2 sm:justify-self-start" disabled={pending || !form.amount}>
            {pending ? "Ranking…" : "Rank my cards"}
          </button>
        </form>
      )}

      {result && !result.ok && <p role="alert" className="text-danger">{result.error}</p>}
      {result?.ok && <Ranking r={result} />}
    </div>
  );
}

function Ranking({ r }: { r: Extract<AdviceResult, { ok: true }> }) {
  return (
    <section aria-labelledby="rank-h" className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="rank-h" className="text-lg font-medium">Your cards, best first</h2>
        <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">Estimate</span>
        <UnverifiedBadge show={r.unverified} />
      </div>
      {r.rows.some((a) => a.forexUnknown) && (
        <p role="note" className="rounded-lg border border-orange-400/40 bg-orange-400/10 p-3 text-sm text-orange-200">
          Some cards&apos; forex markup is not confirmed. It is counted as ₹0 below, so those cards may rank higher than they should.
        </p>
      )}
      <ol className="space-y-3">
        {r.rows.map((a, i) => (
          <li key={a.productKey} className={`card space-y-2 ${i === 0 ? "border-accent" : ""}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-medium">
                {i + 1}. {a.label} {i === 0 && <span className="ml-1 rounded-full bg-accent px-2 py-0.5 text-xs text-bg">Best</span>}
              </p>
              <p className="text-lg font-semibold tabular-nums">{inr(a.net)}</p>
            </div>
            <ul className="space-y-0.5 text-sm text-muted tabular-nums">
              {a.legs.map((l, j) => (
                <li key={j}>
                  {l.productKey ? (
                    <>
                      {inr(l.spend)} × {pts(l.rate)} pts/₹100 ({l.ruleCategory === "default" ? "everything else" : l.ruleCategory}) = {pts(l.points)} pts
                      {l.capKey && a.capUsedBefore[l.capKey] > 0 && <> · {pts(a.capUsedBefore[l.capKey])} cap points already used this month</>}
                      {l.capped && <strong className="text-orange-300"> (cap reached)</strong>}
                    </>
                  ) : <>{inr(l.spend)} earns nothing (no earning rule, or cap used up)</>}
                </li>
              ))}
              <li>Value: {pts(a.points)} pts × {inr(a.pointValue)} = {inr(a.value)}</li>
              {a.markup > 0 && <li>Forex markup {a.forexPct}%: −{inr(a.markup)} · GST 18% on markup: −{inr(a.markupGst)}</li>}
              {a.forexUnknown && <li className="text-orange-300">Forex markup: Not confirmed (counted as ₹0, so this card may look better than it is)</li>}
              <li className="text-fg">Net value: {inr(a.net)}</li>
            </ul>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted">
        Annual fees are excluded. Caps count points already estimated for {r.month} from your saved statements. Based on card rules, not advice.
      </p>
    </section>
  );
}
