import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { loadRewardsData } from "@/lib/data/rewards";
import { loadPaymentData } from "@/lib/data/payments";
import { categoryShares, monthOf, spendByMonth } from "@/lib/engine/spend";
import { findRecurring } from "@/lib/engine/recurring";
import { cardCosts } from "@/lib/engine/costs";
import { buildFacts, monthLabel } from "@/lib/engine/facts";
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
        <h1 className="text-2xl font-semibold">Overview</h1>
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">Overview</h1>
        <SampleBadge show={data.sample} />
      </div>
      <section aria-label="Key figures" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {tiles.map(([label, value, note, href]) => (
          <Link key={label} href={href!} className="card block hover:border-accent">
            <p className="text-sm text-muted">{label}</p>
            <p className="text-xl font-semibold tabular-nums">{value}</p>
            {note && <p className="mt-1 text-xs text-muted">{note}</p>}
          </Link>
        ))}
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
