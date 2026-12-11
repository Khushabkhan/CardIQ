import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { CONSENT_VERSION } from "@/lib/consent";
import { signOut } from "./actions";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/ledger", label: "Ledger" },
  { href: "/report", label: "Report" },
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
        <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 p-4">
          <Link href="/" className="text-lg font-semibold">
            Card<span className="text-accent">IQ</span>
          </Link>
          <ul className="flex flex-1 flex-wrap gap-3 text-sm">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-muted hover:text-fg">{n.label}</Link>
              </li>
            ))}
          </ul>
          <Link href="/upload" className="btn px-3 py-1.5 text-sm">Upload statement</Link>
          <form action={signOut}>
            <button className="text-sm text-muted hover:text-fg">Sign out</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}
