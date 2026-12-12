import Link from "next/link";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { signOut } from "../actions";

const ITEMS = [
  { href: "/report", label: "Report" },
  { href: "/advisor", label: "Advisor" },
  { href: "/cards", label: "My cards" },
  { href: "/settings", label: "Settings" },
];

export default function MorePage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-6 text-[28px] font-semibold tracking-tight">More</h1>
      <div className="card overflow-hidden p-0">
        {ITEMS.map((it) => (
          <Link key={it.href} href={it.href} className="flex items-center justify-between border-b border-border px-5 py-4 text-fg hover:bg-hover">
            {it.label} <span className="text-muted" aria-hidden="true">→</span>
          </Link>
        ))}
        <form action={signOut}>
          <button className="flex w-full items-center justify-between px-5 py-4 text-left text-fg hover:bg-hover">
            Sign out <span className="text-muted" aria-hidden="true">→</span>
          </button>
        </form>
      </div>
      <div className="mt-4"><ThemeToggle withLabel /></div>
    </div>
  );
}
