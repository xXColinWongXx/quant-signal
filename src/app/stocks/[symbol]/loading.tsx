export default function StockLoading() {
  return (
    <div role="status" aria-busy="true" className="space-y-8">
      <p className="text-slate-600">Loading stock details…</p>
      <div aria-hidden="true" className="h-40 rounded-2xl border border-slate-200 bg-white motion-safe:animate-pulse" />
      <div aria-hidden="true" className="h-80 rounded-2xl border border-slate-200 bg-white motion-safe:animate-pulse" />
    </div>
  );
}
