import { writeNarrative } from "@/lib/ai";
import { templateFor, type Facts } from "@/lib/engine/narrative";

/** Async server component: may wait for the AI, so it is rendered inside <Suspense>. */
export async function Narrative({ facts }: { facts: Facts }) {
  const { text, aiWorded } = await writeNarrative(templateFor(facts), facts);
  return (
    <section className="card space-y-2" aria-labelledby="summary-h">
      <h2 id="summary-h" className="text-sm font-medium text-muted">Summary</h2>
      <p className="leading-relaxed">{text}</p>
      <p className="text-xs text-muted">
        {aiWorded ? "Worded by AI. " : ""}Every figure is calculated from your statements.
        This is an observation, not financial advice.
      </p>
    </section>
  );
}

export function NarrativeSkeleton() {
  return (
    <section className="card space-y-2" aria-busy="true" aria-label="Writing summary">
      <div className="h-4 w-24 animate-pulse rounded bg-white/10" />
      <div className="h-4 w-full animate-pulse rounded bg-white/10" />
      <div className="h-4 w-2/3 animate-pulse rounded bg-white/10" />
    </section>
  );
}
