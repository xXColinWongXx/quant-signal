"use client";
import { sessionLabel } from "@/lib/session-label";

const month = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/** Receives only date strings so the server payload stays small; labels are built here. A plain GET form. */
export function SessionPicker({ sessions, date }: { sessions: readonly string[]; date: string }) {
  const groups = new Map<string, string[]>();
  for (let i = sessions.length - 1; i >= 0; i--) {
    const key = month.format(new Date(`${sessions[i]}T00:00:00Z`));
    groups.set(key, [...(groups.get(key) ?? []), sessions[i]]);
  }
  return <form key={date} action="/market" method="get" className="session-pick">
    <label htmlFor="session-date">Session</label>
    <select id="session-date" name="date" defaultValue={date}>
      {[...groups].map(([label, dates]) => <optgroup key={label} label={label}>{dates.map(value => <option key={value} value={value}>{sessionLabel(value)}</option>)}</optgroup>)}
    </select>
    <button type="submit">View</button>
  </form>;
}
