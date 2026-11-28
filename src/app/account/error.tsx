"use client";
import { ArchiveStatement, RetryButton } from "@/components/archive-state";

export default function AccountError() {
  return <ArchiveStatement area="QuantSignal / Account" title="Account unavailable." action={<RetryButton onClick={() => window.location.reload()} />}><p>We couldn’t verify your session. Please try again.</p></ArchiveStatement>;
}
