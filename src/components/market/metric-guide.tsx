/** Plain-language presentation of existing metrics; calculations live in lib/metrics. */
export function MetricGuide() {
  return <details className="metric-guide border-y border-slate-200 py-3 text-sm">
    <summary className="w-fit cursor-pointer font-medium text-teal-800">What do these metrics mean?</summary>
    <dl className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <div><dt className="font-semibold">1D / 5D / 20D return</dt><dd>Closing-price change over 1, 5 or 20 trading observations. The 20D return also describes momentum.</dd></div>
      <div><dt className="font-semibold">Relative volume</dt><dd>Session volume divided by the average of the prior 20 sessions. 1× equals that average; it does not reveal who traded or why.</dd></div>
      <div><dt className="font-semibold">Return z-score</dt><dd>How far the daily return is above or below its prior 60-return average, measured in standard deviations (σ). Negative means below that average.</dd></div>
      <div><dt className="font-semibold">Volume z-score</dt><dd>How far session volume is above or below its prior 20-session average, measured in standard deviations (σ).</dd></div>
      <div><dt className="font-semibold">20D realized volatility</dt><dd>Variation in the last 20 daily returns, expressed as an annualized percentage. It describes past movement, not a forecast.</dd></div>
      <div><dt className="font-semibold">SMA20 / SMA50</dt><dd>Simple averages of the latest 20 or 50 closing prices, including the displayed session. Above or below describes price relative to that average.</dd></div>
    </dl>
    <p className="mt-3 text-xs text-slate-500">Windows use trading observations, not calendar days. Unavailable values are not zero. A high ranking compares tracked stocks; an unusual-activity flag means a rule was met against the stock’s own history.</p>
  </details>;
}
