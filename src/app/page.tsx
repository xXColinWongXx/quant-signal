import type { Metadata } from "next";
import { SessionArchive } from "@/components/landing/session-archive/session-archive";


export const metadata: Metadata = {
  title: "Market activity in historical context",
  description: "Discover unusual market activity. Understand the numbers behind it. Explore transparent quantitative research with QuantSignal.",
};

export default function HomePage() {
  return <SessionArchive />;
}
