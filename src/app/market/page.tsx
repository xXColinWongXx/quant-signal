import { readExploration } from "@/lib/unusual-activity/exploration";
import type { Metadata } from "next";
import Link from "next/link";
import { getUnusualActivity } from "@/lib/unusual-activity/query";
import { ActivityOverview } from "@/components/unusual-activity/overview";
import { ArchiveStatement } from "@/components/archive-state";
import { loadSessionCatalog } from "@/lib/market-data/batch";
import { marketHref, navigationFor, selectSession, type SessionCatalog } from "@/lib/market-data/sessions";
import { sessionLabel } from "@/lib/session-label";
import { universeBreadth } from "@/lib/unusual-activity/breadth";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const date = (await searchParams).date;
  return { title: typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? `Market · ${date}` : "Market" };
}

/** A catalog failure must not take down the latest view; it only removes session selection. */
async function catalogOrNull(): Promise<SessionCatalog | null> {
  try { return await loadSessionCatalog(); } catch { return null; }
}

export default async function MarketPage({ searchParams }: Props) {
  const query = await searchParams;
  const raw = query.date;
  const initial = readExploration(new URLSearchParams(Object.entries(query).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : [])));
  if (raw === undefined) {
    const [report, catalog] = await Promise.all([getUnusualActivity(undefined, undefined, { brief: true }), catalogOrNull()]);
    if (report.status === "error") throw new Error("Unusual activity data could not be loaded.");
    const navigation = catalog ? navigationFor(universeBreadth(report.rows).session, catalog) : null;
    return <ActivityOverview initial={initial} report={report} navigation={navigation} catalog={catalog} />;
  }

  const catalog = await loadSessionCatalog();
  const selection = selectSession(raw, catalog);
  if (selection.status === "latest") throw new Error("A date parameter was supplied.");
  if (selection.status !== "selected") return <SessionUnavailable selection={selection} catalog={catalog} />;
  const { navigation } = selection;
  const report = await getUnusualActivity(undefined, undefined, { brief: true, asOf: navigation.date, historical: navigation.historical });
  if (report.status === "error") throw new Error("Unusual activity data could not be loaded.");
  return <ActivityOverview initial={initial} report={report} navigation={navigation} catalog={catalog} />;
}

/** Invalid, missing and out-of-range dates are stated plainly; another session is offered, never substituted. */
function SessionUnavailable({ selection, catalog }: { selection: Exclude<ReturnType<typeof selectSession>, { status: "latest" | "selected" }>; catalog: SessionCatalog }) {
  const offer = (date: string | null, label: string) => date && <Link className="stage-link" href={marketHref(date)}>{label} · {sessionLabel(date)}</Link>;
  if (selection.status === "invalid") return <ArchiveStatement role="status" area="Market / Session" title="Session date not recognised.">
    <p>Use a calendar date in the form YYYY-MM-DD, for example <code>/market?date={catalog.latest ?? "2026-11-27"}</code>.</p>
    <div className="state-offers">{offer(catalog.latest, "Latest stored session")}</div>
  </ArchiveStatement>;
  if (selection.status === "out_of_range") return <ArchiveStatement role="status" area="Market / Session" title="Outside the stored range.">
    <p>No stored market session exists on {sessionLabel(selection.date)}. {catalog.earliest && catalog.latest ? <>Selectable sessions run from {sessionLabel(catalog.earliest)} to {sessionLabel(catalog.latest)}.</> : "No sessions are stored yet."}</p>
    <div className="state-offers">{offer(catalog.earliest, "Earliest")}{offer(catalog.latest, "Latest")}</div>
  </ArchiveStatement>;
  return <ArchiveStatement role="status" area="Market / Session" title="No session on this date.">
    <p>{selection.reason === "insufficient_history"
      ? <>{sessionLabel(selection.date)} is stored, but too few earlier sessions exist to build complete baselines ({catalog.requiredHistory} sessions are required).</>
      : <>{sessionLabel(selection.date)} has no stored market session. Weekends, exchange holidays, missing provider days and dates where fewer than {catalog.minimumCoverage} of {catalog.universe} tracked stocks have a stored close are not sessions.</>} The nearest selectable sessions are offered; none is chosen for you.</p>
    <div className="state-offers">{offer(selection.before, "Previous")}{offer(selection.after, "Next")}</div>
  </ArchiveStatement>;
}

