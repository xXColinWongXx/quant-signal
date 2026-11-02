import Link from "next/link";

/** A shared identity treatment; never changes the security's name or destination. */
export function SecurityIdentity({ symbol, name, compact = false, flagged = false }: { symbol: string; name?: string; compact?: boolean; flagged?: boolean }) {
  return <span className={`security-identity${compact ? " security-identity-compact" : ""}`}>
    <Link className="security-link" href={`/stocks/${encodeURIComponent(symbol)}`}>{symbol}</Link>{flagged && <span className="ml-2 text-amber-800" aria-label="Unusual activity flagged">◆</span>}
    {name && <span className="security-company" title={compact ? name : undefined}>{name}</span>}
  </span>;
}
