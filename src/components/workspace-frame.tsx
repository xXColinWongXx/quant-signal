"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function WorkspaceFrame({ children, header }: { children: ReactNode; header: ReactNode }) {
  const isLanding = usePathname() === "/";
  return <>
    {!isLanding && header}
    <main id="main-content" tabIndex={-1} className={isLanding ? "landing-main" : "workspace-main workspace-width min-w-0 flex-1 py-5"}>{children}</main>
    {!isLanding && <footer className="workspace-width border-t border-slate-200 py-4 text-xs text-slate-500">QuantSignal / Discover. Understand. Track. Validate.</footer>}
  </>;
}
