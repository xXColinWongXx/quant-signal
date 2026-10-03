import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Watchlist" };

export default function WatchlistPage() {
  return (
    <PagePlaceholder
      title="Watchlist"
      description="Keep the securities you care about in view."
      heading="Your monitoring space"
      message="This space will help you follow securities and spot changes in their market activity. Saving and monitoring securities are not available yet."
    />
  );
}
