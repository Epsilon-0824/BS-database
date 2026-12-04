import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "BS Meta DB — Battle Spirits Classic & Brave Era Card Database",
  description:
    "Fast, Master Duel Meta-style card search and reference database for early Battle Spirits TCG (BS01–BS13 & SD01–SD08).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#080c14] font-sans text-slate-100 selection:bg-amber-500/30 selection:text-amber-100">
        <SiteHeader />
        <main className="min-h-[calc(100vh-3.5rem)]">{children}</main>
      </body>
    </html>
  );
}
