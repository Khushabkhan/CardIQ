"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { parser, type ParsedStatement, type Txn } from "@/lib/parser";
import { reconcile } from "@/lib/parser/reconcile";
import { saveStatement } from "@/app/(app)/upload/actions";
import { SampleBadge } from "@/components/SampleBadge";
import { ReconcileBanner } from "./ReconcileBanner";
import { SummaryEditor } from "./SummaryEditor";
import { TxnEditor } from "./TxnEditor";

type Row = Txn & { key: string };
type Draft = Omit<ParsedStatement, "txns">;

export function UploadFlow({ products }: { products: string[] }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [product, setProduct] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [saving, startSave] = useTransition();

  async function onParse(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get("file");
    if (!(file instanceof File) || file.size === 0) return setError("Choose a statement file first.");
    setError(null);
    setParsing(true);
    try {
      // Parsed in the browser: the file and password are never uploaded or stored.
      const { txns, ...rest } = await parser.parse(file, String(f.get("password") ?? "") || undefined);
      setDraft(rest);
      setRows(txns.map((t) => ({ ...t, key: crypto.randomUUID() })));
      setConfirmed(false);
      setSaved(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read this file.");
    } finally {
      setParsing(false);
    }
  }

  function onSave() {
    if (!draft) return;
    const statement: ParsedStatement = { ...draft, txns: rows.map(({ date, description, amount, kind, currency }) => ({ date, description, amount, kind, currency })) };
    startSave(async () => {
      const res = await saveStatement(statement, product.trim(), confirmed);
      if (res.ok) {
        setSaved(true);
        setDraft(null);
      } else setError(res.error);
    });
  }

  if (saved) {
    return (
      <section className="card space-y-3" role="status">
        <h2 className="font-medium">✓ Statement saved</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="btn">Go to overview</Link>
          <button className="btn-ghost" onClick={() => setSaved(false)}>Upload another</button>
        </div>
      </section>
    );
  }

  if (!draft) {
    return (
      <form onSubmit={onParse} className="card max-w-xl space-y-4">
        <div>
          <label htmlFor="file" className="label">Statement file (PDF)</label>
          <input id="file" name="file" type="file" accept=".pdf,application/pdf" required
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-fg" />
        </div>
        <div>
          <label htmlFor="password" className="label">PDF password (if any)</label>
          <input id="password" name="password" type="password" autoComplete="off" className="input" />
          <p className="mt-1 text-xs text-muted">Used only to open the file in your browser. Never sent or saved.</p>
        </div>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <button className="btn" disabled={parsing}>{parsing ? "Reading…" : "Read statement"}</button>
      </form>
    );
  }

  const rec = reconcile({ ...draft, txns: rows });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-medium">Review and edit</h2>
        <SampleBadge show={draft.source === "sample"} />
      </div>
      <ReconcileBanner {...rec} confirmed={confirmed} onConfirm={setConfirmed} />
      <SummaryEditor s={{ ...draft, txns: [] }} set={(p) => setDraft({ ...draft, ...p })}
        product={product} setProduct={setProduct} products={products} />
      <TxnEditor rows={rows} setRows={setRows} />
      {error && <p role="alert" className="text-danger">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="btn" onClick={onSave} disabled={saving || (!rec.ok && !confirmed)}>
          {saving ? "Saving…" : "Save statement"}
        </button>
        <button className="btn-ghost" onClick={() => { setDraft(null); setError(null); }}>Cancel</button>
      </div>
    </div>
  );
}
