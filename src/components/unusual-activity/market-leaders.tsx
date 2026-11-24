import { MetricHelp } from "@/components/education/metric-help";

import { SecurityIdentity } from "@/components/market/security-identity";
import { sessionLabel } from "@/lib/session-label";
import { Sparkline } from "@/components/market/sparkline";
import { MetricValue } from "@/components/market/presentation";
import type { ActivityRow } from "@/lib/unusual-activity/query";
import { marketLeaders } from "@/lib/unusual-activity/market-leaders";

export function MarketLeaders({ rows }: { rows: ActivityRow[] }) {
  const leaders = marketLeaders(rows);
  return <aside aria-labelledby="market-leaders-heading" className="market-ranking-board min-w-0"><div className="mb-3"><h2 id="market-leaders-heading" className="text-base font-semibold">Session leaders</h2><MetricHelp id="ranking" /><p className="mt-1 text-[11px] text-slate-500">{sessionLabel(leaders.asOf)} · {leaders.eligible} tracked stocks compared</p></div>
    <div className="leader-stack session-leaders-grid">{leaders.groups.map((group, index) => <section key={group.title} className="px-4 py-3"><h3 className="mb-2 text-xs font-semibold"><span className="mr-2 font-mono text-[10px] text-slate-500">0{index + 1}</span>{group.title}</h3>
      {group.rows.length ? <ol>{group.rows.map(({ row, value }, rank) => <li key={row.symbol} className="leader-row"><span className="leader-rank numeric" aria-label={`Rank ${rank + 1}`}>{String(rank + 1).padStart(2,"0")}</span><div className="min-w-0"><SecurityIdentity symbol={row.symbol} name={row.name} compact flagged={row.anomalies.status === "flagged"} /></div><span className="leader-spark"><Sparkline history={row.sparkline} symbol={row.symbol} stretch /></span><span className="numeric shrink-0 text-xs font-semibold"><MetricValue value={value} format={group.format} /></span></li>)}</ol> : <p className="py-3 text-xs text-slate-500">No qualifying values available for this session.</p>}
    </section>)}</div><p className="mt-3 text-[10px] leading-5 text-slate-500">Rankings compare tracked stocks; a high rank alone is not unusual activity. ◆ marks a stock that also met an activity rule. Volatility is annualized; sparkline scales are independent.</p>
  </aside>;
}
