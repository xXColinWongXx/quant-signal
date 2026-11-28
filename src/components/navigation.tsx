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
    <nav aria-label="Main navigation" className="workspace-nav">
      {links.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return <Link key={href} href={href} aria-current={active ? "page" : undefined}>{label}</Link>;
      })}
    </nav>
  );
}
