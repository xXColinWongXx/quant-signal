"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";

export function RetryActivity() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <button disabled={pending} onClick={() => startTransition(() => router.refresh())} className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-60">{pending ? "Refreshing…" : "Refresh activity"}</button>;
}
