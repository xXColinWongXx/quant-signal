import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

const heights = [38, 52, 44, 61, 35, 57, 48, 66, 41, 55, 37, 63, 46, 58, 40, 69, 50, 43, 60, 47, 72];

/** Route loading: the stage opening with a quietly building field. No data is implied. */
export function ArchiveLoading({ area, title, message }: { area: string; title: string; message: string }) {
  return <section role="status" aria-busy="true" className="archive-page archive-state workspace-loading">
    <header className="archive-dateline"><span>{area}</span><span>Loading stored sessions · Daily / EOD</span></header>
    <h1>{title}</h1>
    <p>{message}</p>
    <div className="state-field" aria-hidden="true">{heights.map((h, i) => <i key={i} style={{ "--h": `${h}%`, "--i": i } as CSSProperties} />)}</div>
  </section>;
}

/** Route failures and missing routes: a plain statement on the stage, one recovery action, never raw error detail. */
export function ArchiveStatement({ area, title, children, action, role = "alert" }: { area: string; title: string; children: ReactNode; action?: ReactNode; role?: "alert" | "status" }) {
  return <section role={role} className="archive-page archive-state">
    <header className="archive-dateline"><span>{area}</span><span>Daily / EOD</span></header>
    <h1>{title}</h1>
    <div className="state-body">{children}</div>
    <div className="state-actions">{action}<Link href="/market" className="stage-link">Back to Market</Link></div>
  </section>;
}

export function RetryButton({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} className="stage-action">Try again <span aria-hidden="true">+</span></button>;
}
