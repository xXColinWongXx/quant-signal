"use client";

export default function ScreenerError() {
  return <section role="alert" className="rounded-2xl border border-slate-200 bg-white p-8"><h1 className="text-2xl font-semibold">Screener unavailable</h1><p className="mt-3 text-slate-600">The data could not be loaded. This is not a no-match result. Your filters remain in the URL.</p><button onClick={() => window.location.reload()} className="mt-5 rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white">Try again</button></section>;
}
