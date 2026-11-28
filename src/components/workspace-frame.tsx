"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
export function WorkspaceFrame({ children, header }: { children: ReactNode; header: ReactNode }) {
 const path=usePathname();
 if (path === '/design/cinematic' || path.startsWith('/design/cinematic/')) return <main id="main-content" tabIndex={-1}>{children}</main>;
 const page=path.startsWith('/learn')?'reading':path.includes('sign-')||path==='/account'?'account':'research';
 return <>{header}<main id="main-content" tabIndex={-1} data-page={page} className="workspace-main workspace-width min-w-0 flex-1">{children}</main><footer className="workspace-footer workspace-width"><span>QuantSignal · Daily market research</span><Link href="/learn#limits">Historical evidence, not predictions</Link></footer></>;
}
