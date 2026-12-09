"use client";
import { ArchiveStatement, RetryButton } from "@/components/archive-state";

export default function WorkspaceError() {
  return <ArchiveStatement area="QuantSignal / Unavailable" title="This page could not load." action={<RetryButton onClick={() => window.location.reload()} />}><p>Reload to try again. Your saved watchlists are unchanged.</p></ArchiveStatement>;
}
