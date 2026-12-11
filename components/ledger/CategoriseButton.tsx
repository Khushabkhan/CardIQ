"use client";

import { useState, useTransition } from "react";
import { runCategorisation, type CategoriseOutcome } from "@/app/(app)/ledger/actions";
import { CategoriseSummary } from "./CategoriseSummary";

/** Categorises all uncategorised (or fallback "Other") transactions. */
export function CategoriseButton({ count }: { count: number }) {
  const [pending, start] = useTransition();
  const [outcome, setOutcome] = useState<CategoriseOutcome | null>(null);

  return (
    <section className="card space-y-3 border-amber-400/40">
      <p>
        {count} transaction{count === 1 ? " is" : "s are"} uncategorised or set to “Other” by default.
      </p>
      <button className="btn" disabled={pending} onClick={() => start(async () => setOutcome(await runCategorisation()))}>
        {pending ? "Categorising…" : "Categorise now"}
      </button>
      {outcome && <CategoriseSummary outcome={outcome} />}
    </section>
  );
}
