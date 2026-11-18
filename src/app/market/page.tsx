import type { Metadata } from "next";
import { getUnusualActivity } from "@/lib/unusual-activity/query";
import { ActivityOverview } from "@/components/unusual-activity/overview";

export const metadata: Metadata = { title: "Market" };
export const dynamic = "force-dynamic";

export default async function MarketPage() {
  const report = await getUnusualActivity(undefined, undefined, { brief: true });
  if (report.status === "error") throw new Error("Unusual activity data could not be loaded.");
  return <ActivityOverview report={report} />;
}
