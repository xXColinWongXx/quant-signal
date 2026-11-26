import type { Metadata } from "next";
import { SignalLanding } from "@/components/landing/signal-landing";


export const metadata: Metadata = {
  title: "Market activity in historical context",
  description: "Discover unusual market activity. Understand the numbers behind it. Explore transparent quantitative research with QuantSignal.",
};

export default function HomePage() {
  return <SignalLanding />;
}
