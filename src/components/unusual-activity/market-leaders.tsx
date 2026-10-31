
import { sessionLabel } from "@/lib/session-label";
import { Sparkline } from "@/components/market/sparkline";
import { MetricValue } from "@/components/market/presentation";
import Link from "next/link";
import type { ActivityRow } from "@/lib/unusual-activity/query";
import { marketLeaders } from "@/lib/unusual-activity/market-leaders";

export function MarketLeaders({ rows }: { rows: ActivityRow[] }) {
  const leaders = marketLeaders(rows);
  return <aside aria-labelledby="market-leaders-heading" className="min-w-0"><div className="mb-3"><h2 id="market-leaders-heading" className="text-base font-semibold">Session leaders</h2><p className="mt-1 text-[11px] text-slate-500">{sessionLabel(leaders.asOf)} · {leaders.eligible} tracked stocks compared</p></div>
    <div className="leader-stack">{leaders.groups.map((group, index) => <section key={group.title} className="px-4 py-3"><h3 className="mb-2 text-xs font-semibold"><span className="mr-2 font-mono text-[10px] text-slate-500">0{index + 1}</span>{group.title}</h3>
      {group.rows.length ? <ol>{group.rows.map(({ row, value }) => <li key={row.symbol} className="leader-row"><div className="min-w-0"><Link href={`/stocks/${encodeURIComponent(row.symbol)}`} className="text-xs font-semibold text-teal-800">{row.symbol}</Link>{row.anomalies.status === "flagged" && <span className="ml-2 text-amber-800" title="Unusual activity flagged" aria-label="Unusual activity flagged">◆</span>}<p className="max-w-28 truncate text-[10px] text-slate-500" title={row.name}>{row.name}</p></div><span className="hidden 2xl:block"><Sparkline history={row.sparkline} symbol={row.symbol} /></span><span className="numeric shrink-0 text-xs font-semibold"><MetricValue value={value} format={group.format} /></span></li>)}</ol> : <p className="py-3 text-xs text-slate-500">No qualifying values available for this session.</p>}
    </section>)}</div><p className="mt-3 text-[10px] leading-5 text-slate-500">Rankings compare tracked stocks; a high rank alone is not unusual activity. ◆ marks a stock that also met an activity rule. Volatility is annualized; sparkline scales are independent.</p>
  </aside>;
}
