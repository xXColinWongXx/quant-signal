"use client";
import { ArchiveStatement, RetryButton } from "@/components/archive-state";

export default function MarketError() {
  return <ArchiveStatement area="Market / Unavailable" title="Market data unavailable." action={<RetryButton onClick={() => window.location.reload()} />}><p>Reload to try again. Missing results do not mean no unusual activity.</p></ArchiveStatement>;
}
