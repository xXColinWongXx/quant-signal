export default function StockLoading() {
  return <div role="status" aria-busy="true" className="space-y-5"><p className="text-sm text-slate-500">Loading stock details…</p><div aria-hidden="true" className="h-24 border-b border-slate-200 bg-slate-50 motion-safe:animate-pulse" /><div aria-hidden="true" className="security-workspace"><div className="panel h-96 motion-safe:animate-pulse" /><div className="panel h-72 motion-safe:animate-pulse" /></div><div aria-hidden="true" className="panel h-40 motion-safe:animate-pulse" /></div>;
}
