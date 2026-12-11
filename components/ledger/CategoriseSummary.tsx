import type { CategoriseOutcome } from "@/app/(app)/ledger/actions";

/** Shows how transactions were categorised, plus any AI notice or error. */
export function CategoriseSummary({ outcome }: { outcome: CategoriseOutcome }) {
  if (!outcome.ok) {
    return <p role="alert" className="text-danger">Categorisation failed: {outcome.error}</p>;
  }
  const c = outcome.counts;
  const total = c.override + c.rule + c.ai + c.fallback;
  return (
    <div className="space-y-2" role="status">
      <p>
        Categorised {total} transaction{total === 1 ? "" : "s"}: {c.rule} by rules, {c.ai} by AI
        {c.override ? `, ${c.override} by your choices` : ""}, {c.fallback} set to Other.
      </p>
      {outcome.notice && (
        <p className="rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-200">
          {outcome.notice}
        </p>
      )}
    </div>
  );
}
