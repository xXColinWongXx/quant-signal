import { notFound } from "next/navigation";
import { CinematicLanding } from "@/components/cinematic/cinematic-landing";
import { directions } from "@/components/cinematic/directions";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Cinematic landing study", robots: { index: false, follow: false } };
export function generateStaticParams() { return directions.map(direction => ({ direction })); }
export default async function Page({ params }: { params: Promise<{ direction: string }> }) {
  const { direction } = await params;
  if (!directions.includes(direction as typeof directions[number])) notFound();
  return <CinematicLanding direction={direction as typeof directions[number]} />;
}
