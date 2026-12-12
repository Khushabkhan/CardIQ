"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; icon: React.ReactNode };

const Svg = ({ children, size = 20 }: { children: React.ReactNode; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    {children}
  </svg>
);

const ICON = {
  overview: <Svg><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></Svg>,
  ledger: <Svg><path d="M4 5h16M4 10h16M4 15h10M4 20h16" /></Svg>,
  report: <Svg><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></Svg>,
  rewards: <Svg><path d="M12 2l2.9 6 6.6.6-5 4.5 1.5 6.5L12 16.8 5.9 19.6 7.5 13 2.5 8.6 9 8z" /></Svg>,
  advisor: <Svg><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Svg>,
  payments: <Svg><rect x="2" y="6" width="20" height="13" rx="2" /><path d="M2 10h20M6 15h4" /></Svg>,
  cards: <Svg><rect x="2" y="5" width="20" height="15" rx="2.5" /><path d="M2 10h20" /></Svg>,
  settings: <Svg><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></Svg>,
  more: <Svg size={22}><circle cx="5" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="19" cy="12" r="1.3" /></Svg>,
};

export const NAV: Item[] = [
  { href: "/", label: "Overview", icon: ICON.overview },
  { href: "/ledger", label: "Ledger", icon: ICON.ledger },
  { href: "/report", label: "Report", icon: ICON.report },
  { href: "/rewards", label: "Rewards", icon: ICON.rewards },
  { href: "/advisor", label: "Advisor", icon: ICON.advisor },
  { href: "/payments", label: "Payments", icon: ICON.payments },
  { href: "/cards", label: "My cards", icon: ICON.cards },
  { href: "/settings", label: "Settings", icon: ICON.settings },
];

const TABS: Item[] = [NAV[0], NAV[1], NAV[3], NAV[5], { href: "/more", label: "More", icon: ICON.more }];
const IN_MORE = ["/more", "/report", "/advisor", "/cards", "/settings", "/upload"];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

export function SidebarNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="mt-1 flex flex-col gap-0.5">
      {NAV.map((n) => {
        const on = isActive(path, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
              on ? "bg-accent-soft font-semibold text-accent" : "text-fg-2 hover:bg-hover hover:text-fg"
            }`}
          >
            <span className="inline-flex size-5">{n.icon}</span>
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomTabs() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-surface px-1 pt-1.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden"
    >
      {TABS.map((t) => {
        const on = t.href === "/more" ? IN_MORE.some((h) => isActive(path, h)) : isActive(path, t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-0.5 px-0.5 py-1.5 text-[11px] ${on ? "font-semibold text-accent" : "text-fg-2"}`}
          >
            <span className="inline-flex size-[22px] items-center justify-center">{t.icon}</span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Logo({ small = false }: { small?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-1 no-underline">
      <span
        className={`flex items-center justify-center rounded-lg bg-accent font-bold text-accent-ink ${small ? "size-[26px] text-[13px]" : "size-7 text-sm"}`}
        aria-hidden="true"
      >
        C
      </span>
      <span className={`font-semibold text-fg ${small ? "text-base" : "text-lg"}`}>
        Card<span className="text-accent">IQ</span>
      </span>
    </Link>
  );
}
