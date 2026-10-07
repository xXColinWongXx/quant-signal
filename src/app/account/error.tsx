"use client";

export default function AccountError() {
  return <section role="alert" className="rounded-2xl border border-slate-200 bg-white p-6"><h1 className="text-2xl font-semibold">Account unavailable</h1><p className="mt-3 text-slate-600">We couldn’t verify your session. Please try again.</p><button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white">Try again</button></section>;
}
