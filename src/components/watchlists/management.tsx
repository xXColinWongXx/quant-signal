"use client";

import type { ReactNode } from "react";
import { MutationForm, inputClass } from "./mutation-form";

export function CreateWatchlist() {
  return <MutationForm command="create" label="Create watchlist" resetOnSuccess>
    <label className="mutation-label">Watchlist name
      <input className={inputClass} name="name" required maxLength={80} placeholder="e.g. Technology" />
    </label>
  </MutationForm>;
}

export function WatchlistCard({ id, name, count, children }: { id: string; name: string; count: number; children: ReactNode }) {
  return <section aria-labelledby={`watchlist-${id}`} className="monitor-list">
    <div className="monitor-list-header">
      <div className="min-w-0"><h2 id={`watchlist-${id}`}>{name}</h2>
        <p>{count} {count === 1 ? "security" : "securities"}</p>
      </div>
      <details className="monitor-manage">
        <summary>Manage watchlist</summary>
        <div className="monitor-manage-forms">
          <MutationForm key={name} command="rename" label="Rename watchlist">
            <input name="id" type="hidden" value={id} />
            <label className="mutation-label">Name<input className={inputClass} name="name" defaultValue={name} required maxLength={80} /></label>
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
