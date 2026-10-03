import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Navigation } from "@/components/navigation";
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
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-6 sm:px-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <Link href="/" className="inline-flex items-center gap-3 rounded text-xl font-semibold tracking-tight">
                  <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-lg bg-teal-800 font-mono text-sm text-white">QS</span>
                  QuantSignal
                </Link>
                <p className="mt-2 text-sm text-slate-500">Quantitative Market Activity Monitor</p>
              </div>
              <div className="w-full md:w-72">
                <label htmlFor="stock-search" className="mb-2 block text-xs font-medium text-slate-500">Stock search · Coming soon</label>
                <input id="stock-search" type="search" disabled placeholder="Search symbol or company" className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500 placeholder:text-slate-500" />
              </div>
            </div>
            <Navigation />
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8 sm:py-12">
          {children}
        </main>
        <footer className="mx-auto w-full max-w-6xl px-5 py-6 text-xs text-slate-500 sm:px-8">
          Discover · Understand · Track · Validate
        </footer>
      </body>
    </html>
  );
}
