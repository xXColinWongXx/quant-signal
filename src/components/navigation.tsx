"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/market", label: "Market" },
  { href: "/screener", label: "Screener" },
  { href: "/watchlist", label: "Watchlists" },
  { href: "/learn", label: "Learn" },
];

export function Navigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className="flex gap-1">
      {links.map(({ href, label }) => {
        const active = href === "/" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-teal-900 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
