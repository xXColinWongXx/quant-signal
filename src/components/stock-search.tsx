"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Stock } from "@/lib/stocks/catalog";

type SearchState =
  | { status: "idle" | "loading" | "error"; results: Stock[] }
  | { status: "success"; results: Stock[] };

export function StockSearch() {
  const id = useId();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const requestVersion = useRef(0);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<SearchState>({ status: "idle", results: [] });

  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();
    const version = requestVersion.current;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/stocks/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Search failed");
        const data = await response.json();
        if (!Array.isArray(data.results) || !data.results.every((stock: Stock) => typeof stock?.symbol === "string" && typeof stock?.name === "string")) {
          throw new Error("Invalid search response");
        }
        if (!controller.signal.aborted && version === requestVersion.current) {
          setState({ status: "success", results: data.results });
        }
      } catch {
        if (!controller.signal.aborted && version === requestVersion.current) {
          setState({ status: "error", results: [] });
        }
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, attempt]);

  function select(stock: Stock) {
    requestVersion.current += 1;
    setOpen(false);
    setQuery("");
    setActive(-1);
    setState({ status: "idle", results: [] });
    router.push(`/stocks/${encodeURIComponent(stock.symbol)}`);
  }

  const visible = open && query.trim().length > 0;
  const message = state.status === "loading" ? "Searching…"
    : state.status === "error" ? "Search is unavailable. Please try again."
    : state.status === "success" && !state.results.length ? "No matches among supported securities with available reference data."
    : state.status === "success" ? `${state.results.length} results available.` : "";

  return (
    <div className="relative w-full md:w-72" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActive(-1); }
    }} onKeyDown={(event) => {
      if (event.key === "Escape") { setOpen(false); setActive(-1); input.current?.focus(); }
    }}>
      <label htmlFor={id} className="mb-2 block text-xs font-medium text-slate-500">Stock search · Supported securities</label>
      <input
        ref={input}
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={visible}
        aria-controls={visible ? `${id}-results` : undefined}
        aria-activedescendant={visible && active >= 0 ? `${id}-option-${active}` : undefined}
        autoComplete="off"
        maxLength={100}
        placeholder="Search ticker or company"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          requestVersion.current += 1;
          setQuery(event.target.value);
          setActive(-1);
          setOpen(true);
          setState({ status: event.target.value.trim() ? "loading" : "idle", results: [] });
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            if (state.results.length) setActive((current) => event.key === "ArrowDown" ? (current + 1) % state.results.length : (current <= 0 ? state.results.length - 1 : current - 1));
          }
          if (event.key === "Enter" && visible && active >= 0 && state.results[active]) {
            event.preventDefault();
            select(state.results[active]);
          }
        }}
        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500"
      />
      <span role="status" className="sr-only">{visible ? message : ""}</span>
      {visible && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <ul id={`${id}-results`} role="listbox" aria-label="Matching stocks" aria-busy={state.status === "loading"} className="max-h-72 overflow-y-auto">
            {state.results.map((stock, index) => (
              <li key={stock.symbol} id={`${id}-option-${index}`} role="option" aria-selected={active === index}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(stock)}
                className={`cursor-pointer px-4 py-3 text-sm hover:bg-teal-50 ${active === index ? "bg-teal-50" : ""}`}>
                <span className="block font-semibold text-teal-900">{stock.symbol}</span>
                <span className="block text-slate-600">{stock.name}</span>
              </li>
            ))}
          </ul>
          {state.results.length === 0 && <p className="px-4 py-3 text-sm text-slate-600">{message}</p>}
          {state.status === "error" && (
            <button type="button" className="m-3 mt-0 rounded px-2 py-1 text-sm font-medium text-teal-800 underline" onClick={() => {
              requestVersion.current += 1;
              setState({ status: "loading", results: [] });
              setAttempt((value) => value + 1);
              input.current?.focus();
            }}>Try again</button>
          )}
        </div>
      )}
    </div>
  );
}
