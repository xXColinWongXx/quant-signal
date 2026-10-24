import { Sparkline } from "@/components/market/sparkline";
import { MetricValue } from "@/components/market/presentation";
import Link from "next/link";
import type { ActivityRow } from "@/lib/unusual-activity/query";
import { marketLeaders } from "@/lib/unusual-activity/market-leaders";

export function MarketLeaders({ rows }: { rows: ActivityRow[] }) {
  const leaders = marketLeaders(rows);
  return <section aria-labelledby="market-leaders-heading" className="space-y-4">
    <div><h2 id="market-leaders-heading" className="text-xl font-semibold">Explore the latest session</h2>
      <p className="mt-2 text-sm text-slate-600">{leaders.asOf ? `Session ${leaders.asOf} · Comparing ${leaders.eligible} securities with data for this session.` : "Session data is not available yet."} Price previews show up to one month on independent scales. Rankings describe relative performance within the tracked universe; they do not imply unusual activity.</p></div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{leaders.groups.map((group) => <section key={group.title} className="panel p-4">
      <h3 className="font-semibold">{group.title}</h3>
      {group.title === "Highest realized volatility" && <p className="mt-1 text-xs text-slate-500">20-session window · annualized</p>}
      {group.rows.length ? <ol className="mt-3 divide-y divide-slate-100">{group.rows.map(({ row, value }) => <li key={row.symbol} className="flex items-start justify-between gap-3 py-3">
        <div className="min-w-0"><Link href={`/stocks/${encodeURIComponent(row.symbol)}`} className="font-semibold text-teal-800 underline">{row.symbol}</Link><p className="break-words text-xs text-slate-500">{row.name}</p>{row.anomalies.status === "flagged" && <span className="text-xs font-medium text-amber-800">Unusual activity flagged</span>}</div>
        <div className="flex shrink-0 flex-col items-end"><Sparkline history={row.sparkline} symbol={row.symbol} /><span className="text-sm font-semibold tabular-nums"><MetricValue value={value} format={group.format} /></span></div>
      </li>)}</ol> : <p className="mt-4 text-sm text-slate-500">No qualifying values available for this session.</p>}
    </section>)}</div>
  </section>;
}
