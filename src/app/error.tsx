"use client";

export default function MarketError() {
  return <section role="alert" className="rounded-2xl border border-slate-200 bg-white p-8"><h1 className="text-2xl font-semibold">Unusual activity unavailable</h1><p className="mt-3 text-slate-600">The scan could not be completed. This is not a no-results finding.</p><button onClick={() => window.location.reload()} className="mt-5 rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white">Try again</button></section>;
}
