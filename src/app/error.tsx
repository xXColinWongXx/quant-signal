"use client";

export default function MarketError() {
  return <section role="alert" className="panel p-6 sm:p-8"><h1 className="text-2xl font-semibold">This page could not load</h1><p className="mt-3 text-slate-600">Try loading the page again. Your saved watchlists are not changed by this error.</p><button onClick={() => window.location.reload()} className="mt-5 rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white">Try again</button></section>;
}
