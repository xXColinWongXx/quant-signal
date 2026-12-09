import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import './helpers/register-tsx.mjs';
// Route renders use the local market fixtures; the watchlist control (auth/database actions) is isolated.
registerHooks({ resolve(specifier, context, next) {
  if (specifier === 'next/navigation') return { url: "data:text/javascript,export function useSearchParams(){return null} export function useRouter(){return {refresh(){}}} export function notFound(){throw new Error('NOT_FOUND')}", shortCircuit: true };
  if (specifier === '@/components/watchlists/add-to-watchlist') return { url: 'data:text/javascript,export function AddToWatchlist(){return null}', shortCircuit: true };
  return next(specifier, context);
} });
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { sessionCatalog, selectSession, navigationFor, pricesAsOf, quoteFromHistory, stockHref, marketHref } from '../src/lib/market-data/sessions.ts';
import { getUnusualActivity } from '../src/lib/unusual-activity/query.ts';
import { calculateMetrics } from '../src/lib/metrics/index.ts';
import { calculateAnomalies } from '../src/lib/anomalies/index.ts';
import { universeBreadth } from '../src/lib/unusual-activity/breadth.ts';
import { marketLeaders } from '../src/lib/unusual-activity/market-leaders.ts';
import { activityMap } from '../src/lib/unusual-activity/activity-map.ts';
const { SessionNavigator } = await import('../src/components/market/session-navigator.tsx');
const { DailyMarketBrief } = await import('../src/components/market/daily-brief.tsx');
const { default: MarketPage } = await import('../src/app/market/page.tsx');
const { default: StockPage } = await import('../src/app/stocks/[symbol]/page.tsx');
const { loadSessionCatalog } = await import('./fixtures/demo-batch.ts');
const { getStockPrices } = await import('./fixtures/demo-prices.ts');
const html = element => renderToStaticMarkup(element);

/** Deterministic weekday sessions, oldest first, with a configurable shock on one date. */
function weekdays(n, end) {
  const dates = []; const day = new Date(`${end}T00:00:00Z`);
  while (dates.length < n) { if (day.getUTCDay() !== 0 && day.getUTCDay() !== 6) dates.unshift(day.toISOString().slice(0, 10)); day.setUTCDate(day.getUTCDate() - 1); }
  return dates;
}
function series(dates, seed, shocks = {}) {
  return dates.map((date, i) => {
    const close = 100 + seed + i * .05 + Math.sin(i * .7 + seed) * 1.4 + (shocks[date]?.close ?? 0);
    return { date, open: close - .2, high: close + 1, low: close - 1, close, volume: 1_000_000 + Math.round(Math.sin(i + seed) * 60_000) + (shocks[date]?.volume ?? 0) };
  });
}
const prices = history => ({ currency: 'USD', source: 'demo', quote: quoteFromHistory(history), history });
const loader = map => async symbol => { const value = map.get(symbol); if (!value) throw new Error('missing'); return value; };
const strip = report => JSON.parse(JSON.stringify({ rows: report.rows, brief: report.brief, flagged: report.flagged.map(row => row.symbol) }));

// Catalog --------------------------------------------------------------------------------------------
test('sessions come from stored majority coverage, never from the calendar', () => {
  const coverage = [
    { date: '2026-11-20', covered: 50 }, { date: '2026-11-21', covered: 1 }, // stray Saturday bar
    { date: '2026-11-23', covered: 49 }, { date: '2026-11-24', covered: 24 }, // partial provider day
    { date: '2026-11-25', covered: 25 }, { date: '2026-11-27', covered: 50 }, // 26th: holiday, no rows
  ];
  const catalog = sessionCatalog(coverage, 50, 1);
  assert.deepEqual(catalog.sessions, ['2026-11-20', '2026-11-23', '2026-11-25', '2026-11-27']);
  assert.equal(catalog.minimumCoverage, 25);
  assert.equal(catalog.latest, '2026-11-27');
  const gated = sessionCatalog(coverage, 50, 3);
  assert.deepEqual(gated.supported, ['2026-11-25', '2026-11-27'], 'selection starts once enough sessions exist for full baselines');
  assert.equal(gated.earliest, '2026-11-25');
  assert.deepEqual(sessionCatalog([], 50, 3), { sessions: [], supported: [], latest: null, earliest: null, universe: 50, minimumCoverage: 25, requiredHistory: 3 });
});

test('selection validates dates and never substitutes a different session', () => {
  const catalog = sessionCatalog(['2026-11-18', '2026-11-19', '2026-11-20', '2026-11-23', '2026-11-25', '2026-11-27'].map(date => ({ date, covered: 2 })), 2, 2);
  assert.deepEqual(selectSession(undefined, catalog), { status: 'latest' });
  for (const raw of ['nope', '2026-02-30', '2026-11-2', '20261127', ''] ) assert.equal(selectSession(raw, catalog).status, 'invalid', raw);
  assert.equal(selectSession(['2026-11-20', '2026-11-23'], catalog).status, 'invalid');
  const selected = selectSession('2026-11-23', catalog);
  assert.equal(selected.status, 'selected');
  assert.deepEqual(selected.navigation, { date: '2026-11-23', previous: '2026-11-20', next: '2026-11-25', latest: '2026-11-27', earliest: '2026-11-19', historical: true, position: 3, total: 5 });
  // Weekend and holiday: reported with neighbours, not replaced by them.
  assert.deepEqual(selectSession('2026-11-21', catalog), { status: 'unavailable', date: '2026-11-21', before: '2026-11-20', after: '2026-11-23', reason: 'not_a_session' });
  assert.deepEqual(selectSession('2026-11-26', catalog), { status: 'unavailable', date: '2026-11-26', before: '2026-11-25', after: '2026-11-27', reason: 'not_a_session' });
  // Stored but without a full baseline window.
  assert.equal(selectSession('2026-11-18', catalog).reason, 'insufficient_history');
  assert.equal(selectSession('2026-11-30', catalog).status, 'out_of_range');
  assert.equal(selectSession('2020-01-02', catalog).status, 'out_of_range');
});

test('navigation boundaries disable at the earliest and latest selectable sessions', () => {
  const catalog = sessionCatalog(['2026-11-20', '2026-11-23', '2026-11-24'].map(date => ({ date, covered: 1 })), 1, 1);
  assert.equal(navigationFor('2026-11-20', catalog).previous, null);
  assert.equal(navigationFor('2026-11-24', catalog).next, null);
  assert.equal(navigationFor('2026-11-24', catalog).historical, false);
  assert.equal(navigationFor('2026-11-22', catalog), null);
});

// Point-in-time data --------------------------------------------------------------------------------
test('pricesAsOf removes later observations and rebuilds the quote without mutating input', () => {
  const history = series(weekdays(5, '2026-11-27'), 1);
  const stored = prices(history);
  const before = structuredClone(stored);
  const view = pricesAsOf(stored, '2026-11-25');
  assert.deepEqual(view.history.map(point => point.date), ['2026-11-23', '2026-11-24', '2026-11-25']);
  assert.deepEqual(view.quote, { price: history[2].close, previousClose: history[1].close, asOf: '2026-11-25' });
  assert.deepEqual(stored, before);
  assert.equal(pricesAsOf(stored, '2020-01-01').quote, null);
});

test('appending future observations does not change any calculation for a fixed historical session', async () => {
  const dates = weekdays(140, '2026-11-27');
  const session = '2026-10-30';
  const universe = ['AAA', 'BBB', 'CCC'].map(symbol => ({ symbol, name: symbol }));
  const base = new Map(universe.map(({ symbol }, i) => [symbol, series(dates.filter(date => date <= session), i * 3, { [session]: i === 0 ? { close: 9, volume: 4_000_000 } : {} })]));
  const withFuture = new Map([...base].map(([symbol, history], i) => [symbol, [...history, ...series(dates.filter(date => date > session), i * 3).map(point => ({ ...point, close: point.close * 3, volume: point.volume * 20 }))]]));
  const fixed = await getUnusualActivity(universe, loader(new Map([...base].map(([s, h]) => [s, prices(h)]))), { brief: true, asOf: session, historical: true });
  const extended = await getUnusualActivity(universe, loader(new Map([...withFuture].map(([s, h]) => [s, prices(h)]))), { brief: true, asOf: session, historical: true });
  assert.deepEqual(strip(extended), strip(fixed));
  assert.equal(fixed.brief.session, session);
  assert.equal(fixed.rows[0].anomalies.status, 'flagged', 'the shock is detected from information available on the session');
  assert.equal(fixed.rows[0].price, base.get('AAA').at(-1).close, 'the displayed close is the selected session, not the latest stored close');
});

test('historical snapshots equal the engine run directly on full history with the same as-of date', async () => {
  const dates = weekdays(140, '2026-11-27');
  const history = series(dates, 2);
  const session = '2026-09-15';
  const report = await getUnusualActivity([{ symbol: 'AAA', name: 'AAA' }], loader(new Map([['AAA', prices(history)]])), { asOf: session, historical: true });
  assert.deepEqual(report.rows[0].metrics, calculateMetrics(history, session));
  assert.deepEqual(report.rows[0].anomalies, calculateAnomalies(history, session));
  // Baselines are not truncated by the display date: 81 prior observations remain available.
  assert.equal(report.rows[0].anomalies.evaluatedRules, 4);
  assert.notEqual(report.rows[0].metrics.sma50.value, null);
});

test('the historical Brief compares with the preceding stored session, not the latest session', async () => {
  const dates = weekdays(140, '2026-11-27');
  const session = '2026-11-03', previous = '2026-11-02';
  const universe = [{ symbol: 'AAA', name: 'AAA' }, { symbol: 'BBB', name: 'BBB' }, { symbol: 'GAP', name: 'GAP' }];
  const histories = new Map([
    ['AAA', prices(series(dates, 0, { [session]: { close: 9, volume: 4_000_000 } }))],
    // A volume-only spike on the previous session: flagged then, cleared now.
    ['BBB', prices(series(dates, 4, { [previous]: { volume: 8_000_000 } }))],
    // Missing the previous session entirely: must be unavailable, never "cleared".
    ['GAP', prices(series(dates, 7, { [previous]: { close: 9 } }).filter(point => point.date !== previous))],
  ]);
  const report = await getUnusualActivity(universe, loader(histories), { brief: true, asOf: session, historical: true });
  assert.equal(report.brief.session, session);
  assert.equal(report.brief.previousSession, previous);
  const entry = symbol => report.brief.entries.find(item => item.symbol === symbol);
  assert.equal(entry('AAA').transition, 'new');
  assert.ok(entry('AAA').added.includes('Large Price Move'));
  assert.equal(entry('BBB').transition, 'cleared');
  assert.ok(entry('BBB').previousReasons.includes('High Relative Volume'));
  assert.equal(entry('GAP').transition, 'unavailable');
  assert.match(entry('GAP').unavailable, /Previous comparison session is missing/);
});

test('breadth, leaders and the activity map share the selected session; missing observations stay unavailable', async () => {
  const dates = weekdays(140, '2026-11-27');
  const session = '2026-11-10';
  const universe = ['AAA', 'BBB', 'MISS'].map(symbol => ({ symbol, name: symbol }));
  const histories = new Map([
    ['AAA', prices(series(dates, 0))], ['BBB', prices(series(dates, 5))],
    ['MISS', prices(series(dates, 9).filter(point => point.date !== session))],
  ]);
  const report = await getUnusualActivity(universe, loader(histories), { brief: true, asOf: session, historical: true });
  const breadth = universeBreadth(report.rows);
  assert.equal(breadth.session, session);
  assert.equal(breadth.unavailable, 1);
  assert.equal(breadth.advancing + breadth.declining + breadth.unchanged, 2);
  const miss = report.rows.find(row => row.symbol === 'MISS');
  assert.notEqual(miss.metrics.asOf, session, 'an earlier date is analysed for MISS, and it is excluded from the session views');
  assert.ok(marketLeaders(report.rows).groups.every(group => group.rows.every(({ row }) => row.symbol !== 'MISS')));
  assert.equal(marketLeaders(report.rows).asOf, session);
  assert.ok(activityMap(report.rows).points.every(point => point.symbol !== 'MISS'));
  assert.equal(report.brief.entries.find(entry => entry.symbol === 'MISS').transition, 'unavailable');
});

test('historical rows drop latest-refresh freshness; the latest view keeps it', async () => {
  const history = series(weekdays(100, '2026-11-27'), 1);
  const stored = { ...prices(history), freshness: { status: 'stale', lastSuccess: null, latestSession: '2026-11-27', refreshFailed: false, lastAttempt: null, checkedThrough: null } };
  const universe = [{ symbol: 'AAA', name: 'AAA' }];
  const historical = await getUnusualActivity(universe, loader(new Map([['AAA', stored]])), { asOf: '2026-11-20', historical: true });
  const latest = await getUnusualActivity(universe, loader(new Map([['AAA', stored]])));
  assert.equal(historical.rows[0].freshness, undefined);
  assert.equal(latest.rows[0].freshness.status, 'stale');
});

// URLs and presentation -----------------------------------------------------------------------------
test('URLs keep the selected session and keep latest links plain', () => {
  assert.equal(stockHref('BRK.B', '2026-11-24'), '/stocks/BRK.B?date=2026-11-24');
  assert.equal(stockHref('NVDA'), '/stocks/NVDA');
  assert.equal(stockHref('NVDA', null), '/stocks/NVDA');
  assert.equal(marketHref('2026-11-24'), '/market?date=2026-11-24');
  assert.equal(marketHref(), '/market');
});

test('the navigator distinguishes historical from latest and disables boundaries accessibly', () => {
  const catalog = sessionCatalog(['2026-11-20', '2026-11-23', '2026-11-24'].map(date => ({ date, covered: 1 })), 1, 1);
  const historical = html(createElement(SessionNavigator, { navigation: navigationFor('2026-11-20', catalog), catalog }));
  assert.match(historical, /Historical session/);
  assert.match(historical, /data-historical="true"/);
  assert.match(historical, /aria-disabled="true"[^>]*title="Earliest selectable session"/);
  assert.match(historical, /href="\/market\?date=2026-11-23"[^>]*rel="next"|rel="next"[^>]*href="\/market\?date=2026-11-23"/);
  assert.match(historical, /Return to latest/);
  assert.match(historical, /<form[^>]*action="\/market"/);
  assert.doesNotMatch(historical, /method="post"/, "Next Form retains native GET semantics");
  assert.match(historical, /<option value="2026-11-20" selected="">/);
  assert.doesNotMatch(historical, /2026-11-21|2026-11-22/, 'only stored sessions are offered');
  const latest = html(createElement(SessionNavigator, { navigation: navigationFor('2026-11-24', catalog), catalog }));
  assert.match(latest, /Latest stored session/);
  assert.doesNotMatch(latest, /Return to latest/);
  assert.match(latest, /aria-disabled="true"[^>]*title="Latest stored session"/);
});

test('the historical Brief states session coverage instead of latest-refresh warnings', async () => {
  const dates = weekdays(120, '2026-11-27');
  const universe = [{ symbol: 'AAA', name: 'AAA' }, { symbol: 'BBB', name: 'BBB' }];
  const histories = new Map([['AAA', prices(series(dates, 0))], ['BBB', prices(series(dates, 3).filter(point => point.date !== '2026-11-10'))]]);
  const report = await getUnusualActivity(universe, loader(histories), { brief: true, asOf: '2026-11-10', historical: true });
  const markup = html(createElement(DailyMarketBrief, { brief: report.brief, rows: report.rows, compact: true, session: '2026-11-10', latest: '2026-11-27' }));
  assert.match(markup, /Historical session · 1 of 2 tracked stocks observed on this date/);
  assert.match(markup, /they are not counted as normal/);
  assert.doesNotMatch(markup, /Stored market data freshness|stale histories|without a recorded refresh/);
  assert.match(markup, /href="\/stocks\/[A-Z]+\?date=2026-11-10"/);
});

test('Market page: latest by default, historical by URL, explicit states for bad dates', async () => {
  const catalog = await loadSessionCatalog();
  const date = catalog.supported.at(-5);
  const latest = html(await MarketPage({ searchParams: Promise.resolve({}) }));
  assert.match(latest, /Latest stored session/);
  assert.doesNotMatch(latest, /Return to latest/);
  const historical = html(await MarketPage({ searchParams: Promise.resolve({ date }) }));
  assert.match(historical, /Market \/ Historical session/);
  assert.match(historical, new RegExp(`compared with`));
  assert.match(historical, new RegExp(`href="/stocks/(AAPL|MSFT)\\?date=${date}&amp;market="`));
  assert.match(historical, /Session results/);
  assert.match(html(await MarketPage({ searchParams: Promise.resolve({ date: 'not-a-date' }) })), /Session date not recognised/);
  const weekend = html(await MarketPage({ searchParams: Promise.resolve({ date: '2026-03-07' }) }));
  assert.match(weekend, /No session on this date/);
  assert.match(weekend, /href="\/market\?date=2026-03-06"/);
  assert.match(weekend, /href="\/market\?date=2026-03-09"/);
  assert.match(html(await MarketPage({ searchParams: Promise.resolve({ date: '2030-01-02' }) })), /Outside the stored range/);
  assert.match(html(await MarketPage({ searchParams: Promise.resolve({ date: catalog.sessions[0] }) })), /too few earlier sessions/);
});

test('Stock Detail: point-in-time view by URL, with a way back and no substituted session', async () => {
  const catalog = await loadSessionCatalog();
  const date = catalog.supported.at(-20);
  const stored = await getStockPrices('AAPL');
  const close = stored.history.find(point => point.date === date).close;
  const page = searchParams => StockPage({ params: Promise.resolve({ symbol: 'AAPL' }), searchParams: Promise.resolve(searchParams) });
  const markup = html(await page({ date }));
  assert.match(markup, /Historical view/);
  assert.ok(markup.includes(new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(close)), 'shows the selected session close');
  assert.ok(!markup.includes(new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(stored.quote.price)), 'never shows the latest close');
  assert.match(markup, new RegExp(`href="/market\\?date=${date}"`));
  assert.match(markup, /As known on/);
  assert.match(html(await page({ date: '2026-03-07' })), /Session not available/);
  assert.match(html(await StockPage({ params: Promise.resolve({ symbol: 'NVDA' }), searchParams: Promise.resolve({ date }) })), /No observation on this session/);
  assert.doesNotMatch(html(await page({})), /Historical view/);
});

test('chart research preserves the original Market return session and filters', async () => {
  const catalog=await loadSessionCatalog();
  const date=catalog.supported.at(-20), original=catalog.supported.at(-5);
  const markup=html(await StockPage({params:Promise.resolve({symbol:'AAPL'}),searchParams:Promise.resolve({date,market:'view=declining&sort=symbol',marketDate:original})}));
  assert.match(markup,new RegExp(`href="/market\\?view=declining&amp;sort=symbol&amp;date=${original}#market-results"`));
  assert.match(markup,new RegExp(`Page analysis: ${date}`));
  assert.doesNotMatch(markup,/javascript:|evil\.example/);
});

test('matched event analysis keeps a safe return to its original research selection',async()=>{
 const catalog=await loadSessionCatalog(),prices=await getStockPrices('AAPL'),date=catalog.supported.filter(date=>prices.history.some(p=>p.date===date)).at(-2),origin=catalog.supported.at(-1);
 const research=new URLSearchParams({date:origin,condition:'relativeVolume',horizon:'20',order:'lowest'}).toString();
 const output=html(await StockPage({params:Promise.resolve({symbol:'AAPL'}),searchParams:Promise.resolve({date,research,market:'view=declining&sort=symbol',marketDate:origin})}));
 assert.match(output,/Back to historical research/);assert.ok(output.includes('condition=relativeVolume&amp;horizon=20&amp;order=lowest&amp;date='+origin));
 assert.ok(output.includes('Page analysis: '+date));
});

test('a matched event opened from Screener keeps both the research and the Screener return paths',async()=>{
 const catalog=await loadSessionCatalog(),prices=await getStockPrices('AAPL'),date=catalog.supported.filter(date=>prices.history.some(p=>p.date===date)).at(-2),origin=catalog.supported.at(-1);
 const research=new URLSearchParams({date:origin,condition:'relativeVolume',horizon:'20',order:'lowest'}).toString(),screen=`date=${origin}&relVolume=2`;
 const output=html(await StockPage({params:Promise.resolve({symbol:'AAPL'}),searchParams:Promise.resolve({date,research,screen})}));
 assert.match(output,/Back to historical research/);assert.match(output,/Back to Screener results/);
 const back=output.match(/href="(\/stocks\/AAPL\?[^"]*#historical-context)"/)?.[1]?.replaceAll('&amp;','&');assert.ok(back);
 assert.equal(new URL(back,'https://example.test').searchParams.get('screen'),screen);
 assert.match(output,new RegExp(`href="/screener\\?[^"]*date=${origin}[^"]*#screener-results-heading"`));
 const forged=html(await StockPage({params:Promise.resolve({symbol:'AAPL'}),searchParams:Promise.resolve({date,research,screen:'https://evil.example'})}));
 assert.doesNotMatch(forged,/Back to Screener results|evil\.example/);assert.match(forged,/Back to historical research/);
});

test('a matched event opened from Watchlists keeps research and Watchlist returns; forged watch state is dropped',async()=>{
 const catalog=await loadSessionCatalog(),prices=await getStockPrices('AAPL'),date=catalog.supported.filter(date=>prices.history.some(p=>p.date===date)).at(-2),origin=catalog.supported.at(-1);
 const research=new URLSearchParams({date:origin,condition:'relativeVolume',horizon:'20',order:'lowest'}).toString(),watch='activity=new&sort=return1d&direction=desc';
 const output=html(await StockPage({params:Promise.resolve({symbol:'AAPL'}),searchParams:Promise.resolve({date,research,watch})}));
 assert.match(output,/Back to historical research/);assert.match(output,/Back to Watchlists/);assert.doesNotMatch(output,/Back to Screener results/);
 assert.ok(output.includes('href="/watchlist?activity=new&amp;sort=return1d&amp;direction=desc#watchlist-results"'));
 const back=output.match(/href="(\/stocks\/AAPL\?[^"]*#historical-context)"/)?.[1]?.replaceAll('&amp;','&');assert.ok(back);assert.equal(new URL(back,'https://example.test').searchParams.get('watch'),watch);
 const forged=html(await StockPage({params:Promise.resolve({symbol:'AAPL'}),searchParams:Promise.resolve({date,research,watch:'https://evil.example'})}));
 assert.doesNotMatch(forged,/Back to Watchlists|evil\.example/);assert.match(forged,/Back to historical research/);
});
