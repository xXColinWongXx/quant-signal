"use client";
import { ArchiveStatement, RetryButton } from "@/components/archive-state";

export default function WatchlistError() {
  return <ArchiveStatement area="Watchlists / Unavailable" title="Watchlists unavailable." action={<RetryButton onClick={() => window.location.reload()} />}><p>We couldn’t load your watchlists. Check your connection and try again.</p></ArchiveStatement>;
}
