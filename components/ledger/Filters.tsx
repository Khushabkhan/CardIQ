import Link from "next/link";
import { CATEGORIES } from "@/lib/engine/categories";
import type { LedgerFilter } from "@/lib/engine/ledger";

type Props = {
  filter: LedgerFilter;
  cards: { id: string; label: string }[];
  months: string[];
};

const monthLabel = (m: string) =>
  new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

/** Plain GET form: works without JavaScript and keeps filters in the URL. */
export function Filters({ filter, cards, months }: Props) {
  return (
    <form method="get" className="card grid gap-3 sm:grid-cols-5 sm:items-end" role="search">
      <div>
        <label htmlFor="f-card" className="label">Card</label>
        <select id="f-card" name="card" defaultValue={filter.card ?? ""} className="input">
          <option value="">All cards</option>
          {cards.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-month" className="label">Month</label>
        <select id="f-month" name="month" defaultValue={filter.month ?? ""} className="input">
          <option value="">All months</option>
          {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-cat" className="label">Category</label>
        <select id="f-cat" name="category" defaultValue={filter.category ?? ""} className="input">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          <option value="Uncategorised">Uncategorised</option>
        </select>
      </div>
      <div>
        <label htmlFor="f-q" className="label">Merchant</label>
        <input id="f-q" name="q" type="search" defaultValue={filter.q ?? ""} placeholder="e.g. Amazon" className="input" />
      </div>
      <div className="flex gap-2">
        <button className="btn flex-1">Apply</button>
        <Link href="/ledger" className="btn-ghost">Clear</Link>
      </div>
    </form>
  );
}
