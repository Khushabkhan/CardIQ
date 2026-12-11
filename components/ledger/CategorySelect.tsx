"use client";

import { useState, useTransition } from "react";
import { CATEGORIES, type CategorySource } from "@/lib/engine/categories";
import { setCategory } from "@/app/(app)/ledger/actions";

const SOURCE_LABEL: Record<CategorySource, string> = {
  override: "Your choice",
  rule: "Rule",
  ai: "AI suggestion",
  fallback: "Default",
};

type Props = { txnId: string; merchant: string; category: string | null; source: CategorySource | null };

export function CategorySelect({ txnId, merchant, category, source }: Props) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <select
        aria-label={`Category for ${merchant}`}
        className="input py-1 text-sm"
        value={category ?? ""}
        disabled={pending}
        onChange={(e) => {
          const value = e.target.value;
          setError(null);
          start(async () => {
            const r = await setCategory(txnId, value);
            if (!r.ok) setError(r.error ?? "Could not save.");
          });
        }}
      >
        {!category && <option value="">Uncategorised</option>}
        {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <p className="mt-0.5 text-xs text-muted" aria-live="polite">
        {pending ? `Applying to all ${merchant}…` : error ? <span className="text-danger">{error}</span> : source ? SOURCE_LABEL[source] : ""}
      </p>
    </div>
  );
}
