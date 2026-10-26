import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Navigation } from "@/components/navigation";
import { StockSearch } from "@/components/stock-search";
import { AccountNav } from "@/components/auth/account-nav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Market | QuantSignal", template: "%s | QuantSignal" },
  description: "QuantSignal — Quantitative Market Activity Monitor",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-lg focus:bg-white focus:p-3">
          Skip to content
        </a>
        <header className="workspace-header border-b border-slate-200 bg-white">
          <div className="workspace-width flex flex-wrap items-center gap-x-6 gap-y-2 py-2">
            <Link href="/" className="inline-flex items-center gap-2 rounded text-lg font-semibold tracking-tight">
              <span aria-hidden="true" className="flex size-8 items-center justify-center rounded bg-teal-900 font-mono text-xs text-white">QS</span>
              QuantSignal
            </Link>
            <div className="order-3 w-full border-t border-slate-100 pt-2 md:order-none md:w-auto md:border-0 md:pt-0"><Navigation /></div>
            <div className="order-4 w-full md:order-none md:ml-auto md:w-auto"><StockSearch /></div>
            <div className="ml-auto md:ml-0"><AccountNav /></div>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="workspace-width min-w-0 flex-1 py-5">
          {children}
        </main>
        <footer className="workspace-width border-t border-slate-200 py-4 text-xs text-slate-500">
          QuantSignal / Market intelligence, explained.
        </footer>
      </body>
    </html>
  );
}
