import { SessionLink as Link } from "./exploration";
import { sessionLabel } from "@/lib/session-label";
import { marketHref, type SessionCatalog, type SessionNavigation } from "@/lib/market-data/sessions";
import { SessionPicker } from "./session-picker";

const short = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const day = (date: string) => short.format(new Date(`${date}T00:00:00Z`));

function Step({ date, rel, children }: { date: string | null; rel: "prev" | "next"; children: React.ReactNode }) {
  const label = rel === "prev" ? "Previous session" : "Next session";
  return date
    ? <Link className="session-step" rel={rel} href={marketHref(date)} aria-label={`${label}: ${sessionLabel(date)}`}><span>{children}</span><small>{day(date)}</small></Link>
    : <span className="session-step" aria-disabled="true" title={rel === "prev" ? "Earliest selectable session" : "Latest stored session"}><span>{children}</span><small>{rel === "prev" ? "Earliest" : "Latest"}</small></span>;
}

/** Session selection for Market. Plain links and a GET form: shareable URLs, no client state required. */
export function SessionNavigator({ navigation, catalog }: { navigation: SessionNavigation; catalog: SessionCatalog }) {
  const behind = navigation.total - navigation.position;
  return <nav className="session-nav" aria-label="Market session" data-historical={navigation.historical}>
    <p className="session-mode" aria-live="polite">
      <span>{navigation.historical ? "Historical session" : "Latest stored session"}</span>
      <strong><time dateTime={navigation.date}>{sessionLabel(navigation.date)}</time></strong>
      <span>{navigation.historical ? <>{behind} stored {behind === 1 ? "session" : "sessions"} before the latest, <time dateTime={navigation.latest}>{day(navigation.latest)}</time>. Calculated only from observations through this session.</> : <>Session {navigation.position.toLocaleString("en-US")} of {navigation.total.toLocaleString("en-US")} selectable stored sessions.</>}</span>
    </p>
    <div className="session-controls">
      <Step date={navigation.previous} rel="prev"><span aria-hidden="true">←</span> Previous</Step>
      <SessionPicker sessions={catalog.supported} date={navigation.date} />
      <Step date={navigation.next} rel="next">Next <span aria-hidden="true">→</span></Step>
      {navigation.historical && <Link className="session-latest" href="/market">Return to latest<span aria-hidden="true"> →|</span></Link>}
    </div>
  </nav>;
}
