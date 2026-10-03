import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Screener" };

export default function ScreenerPage() {
  return (
    <PagePlaceholder
      title="Screener"
      description="Explore securities using the conditions that matter to you."
      heading="Find activity on your terms"
      message="Screening by price moves, volume, trend, and volatility will be available here. Filters and results are coming in a future update."
    />
  );
}
