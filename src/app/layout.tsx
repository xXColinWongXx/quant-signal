import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Navigation } from "@/components/navigation";
import { StockSearch } from "@/components/stock-search";
import { AccountNav } from "@/components/auth/account-nav";
import { WorkspaceFrame } from "@/components/workspace-frame";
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
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <WorkspaceFrame header={<header className="workspace-header">
          <div className="workspace-width workspace-header-row">
            <Link href="/" className="workspace-brand" aria-label="QuantSignal home">QuantSignal<span aria-hidden="true">✳</span></Link>
            <Navigation />
            <div className="workspace-search"><StockSearch /></div>
            <div className="workspace-account"><AccountNav /></div>
          </div>
        </header>}>
          {children}
        </WorkspaceFrame>
      </body>
    </html>
  );
}
