import { inr } from "@/lib/format";

type Props = {
  ok: boolean; calc: number; stated: number;
  confirmed: boolean; onConfirm: (v: boolean) => void;
};

export function ReconcileBanner({ ok, calc, stated, confirmed, onConfirm }: Props) {
  return (
    <section
      aria-live="polite"
      className={`card ${ok ? "border-accent/50" : "border-danger/60"}`}
    >
      <h2 className="font-medium">
        {ok ? "✓ Totals match" : "⚠ Totals do not match"}
      </h2>
      <p className="mt-1 text-sm text-muted">
        Opening balance + transactions + finance charges = <span className="tabular-nums text-fg">{inr(calc)}</span>.
        Statement says total due is <span className="tabular-nums text-fg">{inr(stated)}</span>
        {!ok && <> (difference <span className="tabular-nums text-fg">{inr(calc - stated)}</span>)</>}.
      </p>
      {!ok && (
        <label className="mt-3 flex items-start gap-3">
          <input
            type="checkbox" className="mt-1 size-4 accent-accent"
            checked={confirmed} onChange={(e) => onConfirm(e.target.checked)}
          />
          <span>I have checked the figures below and want to save this statement anyway.</span>
        </label>
      )}
    </section>
  );
}
