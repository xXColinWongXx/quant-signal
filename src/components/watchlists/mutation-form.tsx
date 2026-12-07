"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { mutateWatchlist } from "@/app/watchlist/actions";
import type { ActionResult, Command } from "@/lib/watchlists/commands";

export const inputClass = "archive-input min-h-11";
export const buttonClass = "archive-button min-h-11";

export function MutationForm({ command, children, label, confirmation, resetOnSuccess, onSaved, disabled = false }: {
  command: Command; children: ReactNode; label: string; confirmation?: string;
  disabled?: boolean; resetOnSuccess?: boolean; onSaved?: (result: ActionResult) => void | Promise<void>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || pending || (confirmation && !window.confirm(confirmation))) return;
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
    <form onSubmit={submit} aria-label={label} aria-busy={pending} className="mutation-form">
      <fieldset disabled={pending}>
        {children}
        <button className={buttonClass} disabled={pending || disabled}>{pending ? "Saving…" : label}</button>
      </fieldset>
      {result && <p role={result.ok ? "status" : "alert"} className="mutation-result">
        {result.message} {result.unauthenticated && <Link className="underline" href="/sign-in">Sign in</Link>}
      </p>}
    </form>
  );
}
