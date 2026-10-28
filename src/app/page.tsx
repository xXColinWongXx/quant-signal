import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { SignalLanding } from "@/components/landing/signal-landing";
import "./landing.css";

const interfaceFont = DM_Sans({ subsets: ["latin"], variable: "--font-landing-ui", display: "swap" });

export const metadata: Metadata = {
  title: "Find the extraordinary in the everyday market",
  description: "Discover unusual market activity. Understand the numbers behind it. Explore transparent quantitative research with QuantSignal.",
};

export default function HomePage() {
  return <div className={interfaceFont.variable}><SignalLanding /></div>;
}
