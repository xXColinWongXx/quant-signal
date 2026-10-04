"use client";

export default function StockError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section role="alert" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <h1 className="text-2xl font-semibold">Stock details are unavailable</h1>
      <p className="mt-3 text-slate-600">We couldn’t load this security’s price data. Please try again.</p>
      <button type="button" onClick={reset} className="mt-5 rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900">Try again</button>
    </section>
  );
}
