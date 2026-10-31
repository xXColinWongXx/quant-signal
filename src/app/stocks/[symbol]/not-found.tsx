import Link from "next/link";

export default function StockNotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-semibold">Stock not found</h1>
      <p className="text-slate-600">This stock is not currently tracked by QuantSignal. Try another ticker or company using stock search.</p>
      <Link href="/market" className="inline-block rounded text-teal-800 underline">Back to Market</Link>
    </div>
  );
}
