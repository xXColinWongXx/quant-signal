"use client";

import Link from "next/link";
import { safeResearchReturn } from "@/lib/watchlists/research-return";
import { useRef, useState } from "react";
import { loadWatchlists } from "@/app/watchlist/actions";
import type { ListResult } from "@/lib/watchlists/commands";
import { MutationForm, buttonClass, inputClass } from "./mutation-form";

export function AddToWatchlist({ symbol, historical = false }: { symbol: string; historical?: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => { setOpen(false); requestAnimationFrame(() => trigger.current?.focus()); };
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ListResult | null>(null);
  const [selected, setSelected] = useState("");
  const [returnTo, setReturnTo] = useState<string | null>(null);
  async function load(preferred?: string) {
    setLoading(true);
    try {
      const response = await loadWatchlists();
      setResult(response);
      if (response.ok) setSelected(preferred ?? response.lists[0]?.id ?? "");
    } catch {
      setResult({ ok: false, message: "Could not load watchlists. Check your connection and try again." });
    } finally { setLoading(false); }
  }
  if (!open) return <button ref={trigger} aria-expanded={false} className={buttonClass} onClick={() => { setReturnTo(safeResearchReturn(window.location.pathname + window.location.search)); setOpen(true); void load(); }}>Add to watchlist</button>;
  return (
    <section onKeyDown={event => { if (event.key === "Escape") close(); }} aria-label={`Save ${symbol} to a watchlist`} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-semibold">Add {symbol} to watchlist</h2>
        <button className="rounded text-sm text-slate-600 underline" onClick={close}>Close</button>
      </div>
      {historical && <p className="text-sm">Watchlists monitor the latest stored data. Adding this security does not save the historical session.</p>}
      {loading ? <p role="status" className="text-sm text-slate-600">Loading your watchlists…</p> : result && !result.ok ? (
        <div role="alert" className="text-sm text-slate-600">
          <p>{result.message}</p>
          {result.unauthenticated ? <Link className="text-teal-800 underline" href={returnTo ? `/sign-in?returnTo=${encodeURIComponent(returnTo)}` : "/sign-in"}>Sign in</Link>
            : <button className="text-teal-800 underline" onClick={() => void load()}>Try again</button>}
        </div>
      ) : result?.ok && <>
        <p className="watch-memberships">Saved in: {result.lists.filter(list => list.items.some(item => item.symbol === symbol)).map(list => list.name).join(", ") || "No watchlists yet"}.</p>
        {result.lists.length > 0 ? <MutationForm command="add" label={result.lists.find(list => list.id === selected)?.items.some(item => item.symbol === symbol) ? "Already saved" : "Add stock"} disabled={!!result.lists.find(list => list.id === selected)?.items.some(item => item.symbol === symbol)} onSaved={() => load(selected)} key={`${symbol}-${selected}`}>
          <input type="hidden" name="symbol" value={symbol} />
          <label className="grid gap-1 text-sm">Watchlist
            <select name="id" value={selected} onChange={(event) => setSelected(event.target.value)} className={inputClass} required>
              {result.lists.map((list) => <option key={list.id} value={list.id}>{list.name}{list.items.some((item) => item.symbol === symbol) ? " · already added" : ""}</option>)}
            </select>
          </label>
        </MutationForm> : <p className="text-sm text-slate-600">Create your first watchlist, then add {symbol}.</p>}
        <MutationForm command="create" label="Create watchlist" resetOnSuccess onSaved={(saved) => load(saved.id)}>
          <label className="grid gap-1 text-sm">New watchlist name<input name="name" required maxLength={80} className={inputClass} placeholder="e.g. Technology" /></label>
        </MutationForm>
        <Link href="/watchlist" className="inline-block text-sm font-medium text-teal-800 underline">Manage watchlists</Link>
      </>}
    </section>
  );
}
