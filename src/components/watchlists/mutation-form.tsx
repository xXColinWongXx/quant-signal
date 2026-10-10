"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { mutateWatchlist } from "@/app/watchlist/actions";
import type { ActionResult, Command } from "@/lib/watchlists/commands";

export const inputClass = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";
export const buttonClass = "rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-60 disabled:cursor-wait";

export function MutationForm({ command, children, label, confirmation, resetOnSuccess, onSaved }: {
  command: Command; children: ReactNode; label: string; confirmation?: string;
  resetOnSuccess?: boolean; onSaved?: (result: ActionResult) => void | Promise<void>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || (confirmation && !window.confirm(confirmation))) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setResult(null);
    startTransition(async () => {
      try {
        const response = await mutateWatchlist(command, data);
        setResult(response);
        if (response.ok) {
          if (resetOnSuccess) form.reset();
          await onSaved?.(response);
          router.refresh();
        }
      } catch {
        setResult({ ok: false, message: "Could not confirm your change. Refresh to check its status before retrying." });
      }
    });
  }
  return (
    <form onSubmit={submit} aria-label={label} aria-busy={pending} className="space-y-2">
      <fieldset disabled={pending} className="flex flex-wrap items-end gap-2">
        {children}
        <button className={buttonClass} disabled={pending}>{pending ? "Saving…" : label}</button>
      </fieldset>
      {result && <p role={result.ok ? "status" : "alert"} className={`text-sm ${result.ok ? "text-teal-800" : "text-red-700"}`}>
        {result.message} {result.unauthenticated && <Link className="underline" href="/sign-in">Sign in</Link>}
      </p>}
    </form>
  );
}
