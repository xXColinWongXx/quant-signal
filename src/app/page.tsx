import type { Metadata } from "next";
import { SignalLanding } from "@/components/landing/signal-landing";
import "./landing.css";

export const metadata: Metadata = {
  title: "Find the extraordinary in the everyday market",
  description: "Discover unusual market activity. Understand the numbers behind it. Explore transparent quantitative research with QuantSignal.",
};

export default function HomePage() {
  return <SignalLanding />;
}
