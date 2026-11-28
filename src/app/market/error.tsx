"use client";
import { ArchiveStatement, RetryButton } from "@/components/archive-state";

export default function MarketError() {
  return <ArchiveStatement area="Market / Unavailable" title="Market data unavailable." action={<RetryButton onClick={() => window.location.reload()} />}><p>Market data could not be loaded. This is not a no-results finding.</p></ArchiveStatement>;
}
