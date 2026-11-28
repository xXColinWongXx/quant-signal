"use client";
import { useId, useTransition } from "react";
import { useRouter } from "next/navigation";

export function RetryActivity() {
  const router = useRouter();
  const descriptionId = useId();
  const [pending, startTransition] = useTransition();
  return <div className="market-retry">
    <button type="button" aria-describedby={descriptionId} disabled={pending} onClick={() => startTransition(() => router.refresh())} className="market-retry-button">{pending ? "Reloading…" : "Reload results"}</button>
    <p id={descriptionId}>Does not fetch new market data.</p>
  </div>;
}
