"use client";
import { ArchiveStatement, RetryButton } from "@/components/archive-state";

export default function StockError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ArchiveStatement area="Stock analysis / Unavailable" title="Stock details are unavailable." action={<RetryButton onClick={reset} />}><p>We couldn’t load this security’s price data. Please try again.</p></ArchiveStatement>;
}
