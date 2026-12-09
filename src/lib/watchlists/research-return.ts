/** Only internal research routes can be a post-auth destination. */
export function safeResearchReturn(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 2400 || !raw.startsWith("/") || raw.startsWith("//") || /[\\\x00-\x1f]/.test(raw)) return null;
  try {
    const url = new URL(raw, "https://research.invalid");
    if (url.origin !== "https://research.invalid" || !/^\/(market|screener|watchlist|stocks\/[A-Za-z0-9.-]+)$/.test(url.pathname)) return null;
    return url.pathname + url.search + url.hash;
  } catch { return null; }
}
