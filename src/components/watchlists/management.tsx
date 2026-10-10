"use client";

import type { ReactNode } from "react";
import { MutationForm, inputClass } from "./mutation-form";

export function CreateWatchlist() {
  return <MutationForm command="create" label="Create watchlist" resetOnSuccess>
    <label className="grid gap-2 text-sm font-medium">Watchlist name
      <input className={inputClass} name="name" required maxLength={80} placeholder="e.g. Technology" />
    </label>
  </MutationForm>;
}

export function WatchlistCard({ id, name, count, children }: { id: string; name: string; count: number; children: ReactNode }) {
  return <section aria-labelledby={`watchlist-${id}`} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0"><h2 id={`watchlist-${id}`} className="break-words text-xl font-semibold">{name}</h2>
        <p className="mt-1 text-sm text-slate-500">{count} {count === 1 ? "security" : "securities"}</p>
      </div>
      <details className="max-w-full text-sm">
        <summary className="cursor-pointer rounded text-teal-800 font-medium">Manage watchlist</summary>
        <div className="mt-4 space-y-4">
          <MutationForm key={name} command="rename" label="Rename watchlist">
            <input name="id" type="hidden" value={id} />
            <label className="grid gap-1">Name<input className={inputClass} name="name" defaultValue={name} required maxLength={80} /></label>
          </MutationForm>
          <MutationForm command="delete" label="Delete watchlist" confirmation={`Delete “${name}” and all its saved items? This cannot be undone.`}>
            <input name="id" type="hidden" value={id} />
          </MutationForm>
        </div>
      </details>
    </div>
    {children}
  </section>;
}
