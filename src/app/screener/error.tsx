"use client";
import { ArchiveStatement, RetryButton } from "@/components/archive-state";

export default function ScreenerError() {
  return <ArchiveStatement area="Screener / Unavailable" title="Screener unavailable." action={<RetryButton onClick={() => window.location.reload()} />}><p>The data could not be loaded. This is not a no-match result. Your filters remain in the URL.</p></ArchiveStatement>;
}
