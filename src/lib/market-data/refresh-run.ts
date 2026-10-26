/** Separate pacing/lease checks from the adapter's actual network timeout. */
export function requestGate(renew: () => Promise<void>, options: {
  now?: () => number; sleep?: (ms: number) => Promise<void>;
} = {}) {
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)));
  let lastStart: number | null = null;
  return async () => {
    if (lastStart !== null) {
      const wait = Math.max(0, lastStart + 8000 - now());
      if (wait) await sleep(wait);
    }
    await renew();
    lastStart = now();
  };
}

export function refreshSummary(total: number, results: readonly { status: "updated" | "cached" | "busy" | "failed" }[]) {
  const counts = { updated: 0, cached: 0, busy: 0, failed: 0, unattempted: Math.max(0, total - results.length) };
  for (const result of results) counts[result.status]++;
  return { ...counts, complete: counts.updated + counts.cached === total && !counts.busy && !counts.failed && !counts.unattempted };
}
