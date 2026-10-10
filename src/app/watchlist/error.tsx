"use client";

export default function WatchlistError() {
  return <section role="alert" className="rounded-2xl border border-slate-200 bg-white p-8"><h1 className="text-2xl font-semibold">Watchlists unavailable</h1><p className="mt-3 text-slate-600">We couldn’t load your watchlists. Check your connection and try again.</p><button className="mt-5 rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white" onClick={() => window.location.reload()}>Try again</button></section>;
}
