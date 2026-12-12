import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { CONSENT_VERSION } from "@/lib/consent";
import { signOut } from "./actions";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/ledger", label: "Ledger" },
  { href: "/report", label: "Report" },
  { href: "/rewards", label: "Rewards" },
  { href: "/advisor", label: "Advisor" },
  { href: "/payments", label: "Payments" },
  { href: "/cards", label: "My cards" },
  { href: "/settings", label: "Settings" },
];

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  const { count } = await supabase
    .from("consents")
    .select("id", { count: "exact", head: true })
    .eq("version", CONSENT_VERSION);
  if (!count) redirect("/consent"); // also re-asks when the consent text changes

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border">
        <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 p-4">
          <Link href="/" className="text-lg font-semibold">
            Card<span className="text-accent">IQ</span>
          </Link>
          {/* Mobile: links get their own full-width row below the brand and actions. */}
          <ul className="order-last flex w-full flex-wrap gap-x-4 gap-y-2 text-sm sm:order-none sm:w-auto sm:flex-1">
            {NAV.map((n) => (
              <li key={n.href} className="shrink-0">
                <Link href={n.href} className="text-muted hover:text-fg">{n.label}</Link>
              </li>
            ))}
          </ul>
          <div className="ml-auto flex items-center gap-3 sm:ml-0">
            <Link href="/upload" className="btn whitespace-nowrap px-3 py-1.5 text-sm">Upload statement</Link>
            <form action={signOut}>
              <button className="whitespace-nowrap text-sm text-muted hover:text-fg">Sign out</button>
            </form>
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}
