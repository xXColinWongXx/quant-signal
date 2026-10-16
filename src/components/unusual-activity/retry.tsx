"use client";
import { useId, useTransition } from "react";
import { useRouter } from "next/navigation";

export function RetryActivity() {
  const router = useRouter();
  const descriptionId = useId();
  const [pending, startTransition] = useTransition();
  return <div className="space-y-2">
    <button type="button" aria-describedby={descriptionId} disabled={pending} onClick={() => startTransition(() => router.refresh())} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60">{pending ? "Reloading…" : "Reload results"}</button>
    <p id={descriptionId} className="max-w-xs text-xs text-slate-500">Reloads stored results. Daily market data updates separately.</p>
  </div>;
}
