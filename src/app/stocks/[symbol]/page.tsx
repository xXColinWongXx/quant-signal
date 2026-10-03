import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PagePlaceholder } from "@/components/page-placeholder";
import { findStock } from "@/lib/stocks/catalog";

type Props = { params: Promise<{ symbol: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const stock = findStock((await params).symbol);
  return { title: stock ? `${stock.symbol} — ${stock.name}` : "Stock not found" };
}

export default async function StockPage({ params }: Props) {
  const stock = findStock((await params).symbol);
  if (!stock) notFound();

  return (
    <PagePlaceholder
      title={stock.symbol}
      description={stock.name}
      heading="Stock details are coming soon"
      message="This security is part of our sample search catalog. Live prices, historical charts, and market data are not connected yet."
    />
  );
}
