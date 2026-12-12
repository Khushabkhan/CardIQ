import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { CONSENT_VERSION } from "@/lib/consent";
import { BottomTabs, Logo, SidebarNav } from "@/components/shell/Nav";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { signOut } from "./actions";

const UploadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M12 5v12M6 11l6-6 6 6M5 19h14" />
  </svg>
);

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  const { count } = await supabase
    .from("consents")
    .select("id", { count: "exact", head: true })
    .eq("version", CONSENT_VERSION);
  if (!count) redirect("/consent"); // also re-asks when the consent text changes

  const email = user.email ?? "";

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop: sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-4 border-r border-border bg-sunken px-4 py-5 lg:flex">
        <Logo />
        <Link href="/upload" className="btn w-full">
          <UploadIcon /> Upload statement
        </Link>
        <SidebarNav />
        <div className="mt-auto flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent" aria-hidden="true">
              {(email[0] ?? "?").toUpperCase()}
            </span>
            <span className="meta min-w-0 truncate" title={email}>{email}</span>
          </div>
          <div className="flex gap-2">
            <form action={signOut} className="flex-1">
              <button className="btn-ghost btn-sm w-full">Sign out</button>
            </form>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Mobile: top bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3 lg:hidden">
        <Logo small />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/upload" className="btn btn-sm">Upload</Link>
        </div>
      </header>

      <main className="page-fade mx-auto w-full min-w-0 max-w-[1120px] flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8">
        {children}
      </main>

      <BottomTabs />
    </div>
  );
}
