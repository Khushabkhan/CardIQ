import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { loadRewardsData } from "@/lib/data/rewards";
import { loadPaymentData } from "@/lib/data/payments";
import { categoryShares, monthOf, spendByMonth } from "@/lib/engine/spend";
import { findRecurring } from "@/lib/engine/recurring";
import { cardCosts } from "@/lib/engine/costs";
import { buildFacts, monthLabel, monthShort } from "@/lib/engine/facts";
import { earnedValue, rewardEfficiency } from "@/lib/engine/rewards";
import { daysBetween, paymentHistory } from "@/lib/engine/payments";
import { inr, pct } from "@/lib/format";
import { todayIST } from "@/lib/date";
import { SampleBadge } from "@/components/SampleBadge";
import { Narrative, NarrativeSkeleton } from "@/components/report/Narrative";

const LINKS = [
  ["/upload", "Upload statement"], ["/report", "Spending report"], ["/rewards", "Rewards"],
  ["/advisor", "Purchase advisor"], ["/payments", "Payments"],
] as const;

export default async function Overview() {
  const { supabase } = await requireUser();
  const [data, pay] = await Promise.all([loadRewardsData(supabase), loadPaymentData(supabase)]);
  if (!data || !pay) return <p role="alert" className="text-danger">Could not load your overview. Please refresh.</p>;

  const months = spendByMonth(data.txns);
  if (!pay.statements.length || !months.length) {
    return (
      <div className="space-y-6">
        <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Overview</h1><p className="mt-1 text-sm text-fg-2">Welcome back. Here is where your money and rewards went.</p></div>
        <section className="card space-y-4 text-center">
          <p className="text-muted">No statements yet. Upload your first credit card statement to get started.</p>
          <Link href="/upload" className="btn">Upload statement</Link>
        </section>
      </div>
    );
  }

  const latest = months.at(-1)!;
  const costs = cardCosts(data.txns, data.statements);
  const facts = buildFacts({
    month: latest, shares: categoryShares(data.txns.filter((t) => monthOf(t.date) === latest.month)),
    recurring: findRecurring(data.txns), costs: costs.months.find((c) => c.month === latest.month),
    cardCount: Object.keys(latest.byCard).length,
  });

  const pvOf = (id: string) => data.cards.find((c) => c.id === id)?.pointValue ?? null;
  const earned = earnedValue(data.rewardRows, pvOf);
  const potential = data.ownedProducts.length
    ? rewardEfficiency(data.txns, data.ownedProducts, Object.fromEntries(data.cards.map((c) => [c.id, c.product]))).potential
    : null;
  const left = potential == null || earned == null ? null : Math.max(0, potential - earned);

  const today = todayIST();
  const next = paymentHistory(pay.statements).filter((o) => !o.known).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const days = next ? daysBetween(today, next.dueDate) : null;

  const tiles: [string, string, string?, string?][] = [
    [`Net spend · ${monthLabel(latest.month)}`, inr(latest.total),
      latest.change == null ? "No previous month to compare" : `${latest.change > 0 ? "+" : ""}${pct(latest.change)} vs previous month`, "/report"],
    ["Rewards earned (value)", earned == null ? "—" : inr(earned), earned == null ? "Set point values in Rewards" : "Points on your statements × point value", "/rewards"],
    ["Left on the table (estimate)", left == null ? "—" : inr(left), potential == null ? "Choose your cards in My cards" : "Best owned card per category vs earned", "/rewards"],
    ["Next due date", next ? next.dueDate : "Nothing due", next && days != null ? (days >= 0 ? `${days} days left · ${inr(next.totalDue)}` : `${-days} days ago · ${inr(next.totalDue)}`) : undefined, "/payments"],
    ["Card costs paid", inr(costs.total.total), "Fees, interest and forex, with GST", "/report"],
  ];

  const [hero, ...rest] = tiles;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Overview</h1><p className="mt-1 text-sm text-fg-2">Welcome back. Here is where your money and rewards went.</p></div>
        <SampleBadge show={data.sample} />
      </div>
      <section aria-label="Key figures" className="space-y-4">
        <Link href="/report" className="card flex flex-wrap items-center justify-between gap-6 p-6 hover:border-accent sm:p-7">
          <div>
            <p className="stat-label">{hero[0]}</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <p className="text-[34px] font-semibold tracking-tight sm:text-[40px]">{hero[1]}</p>
              {latest.change != null && (
                <span className={`pill ${latest.change > 0 ? "pill-bad" : "pill-ok"}`}>
                  {latest.change > 0 ? "↑" : "↓"} {pct(Math.abs(latest.change))} vs previous month
                </span>
              )}
            </div>
            {latest.change == null && <p className="meta mt-2">No previous month to compare</p>}
          </div>
          <MonthBars months={months.slice(-3).map((m) => ({ label: monthShort(m.month), total: m.total }))} />
        </Link>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rest.map(([label, value, note, href]) => (
            <Link key={label} href={href!} className="card block hover:border-accent">
              <p className="stat-label">{label}</p>
              <p className="stat-value">{value}</p>
              {note && <p className="meta mt-1.5">{note}</p>}
            </Link>
          ))}
        </div>
      </section>
      <Suspense fallback={<NarrativeSkeleton />}>
        <Narrative facts={facts} />
      </Suspense>
      <nav aria-label="Quick links" className="flex flex-wrap gap-2">
        {LINKS.map(([href, label]) => <Link key={href} href={href} className={href === "/upload" ? "btn" : "btn-ghost"}>{label}</Link>)}
      </nav>
    </div>
  );
}

/** Net spend for the last few months; the latest bar is highlighted. Each bar's value is in its tooltip. */
function MonthBars({ months }: { months: { label: string; total: number }[] }) {
  if (months.length < 2) return null;
  const max = Math.max(...months.map((m) => m.total), 1);
  const H = 64, W = 44, GAP = 16;
  return (
    <svg width={months.length * (W + GAP)} height={H + 20} role="img" aria-label={`Net spend, last ${months.length} months`} className="shrink-0">
      {months.map((m, i) => {
        const h = Math.max(4, (Math.max(0, m.total) / max) * H);
        const x = i * (W + GAP) + GAP / 2;
        return (
          <g key={m.label}>
            <title>{`${m.label}: ${inr(m.total)}`}</title>
            <rect x={x} y={H - h} width={W} height={h} rx={4} fill={i === months.length - 1 ? "var(--brand)" : "var(--brand-soft)"} />
            <text x={x + W / 2} y={H + 14} textAnchor="middle" fontSize={10} fill="var(--muted)">{m.label}</text>
          </g>
        );
      })}
    </svg>
  );
}
