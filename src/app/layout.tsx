import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { BodloAssistantWidget } from "@/components/assistant/BodloAssistantWidget";
import { Footer } from "@/components/layout/Footer";

import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";
import BodloNavbar from "@/components/layout/Navbar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "Bodlo — Community Marketplace for Pre-Owned Goods",
    template: "%s | Bodlo",
  },
  description:
    "Buy and sell verified pre-owned goods safely within your community on Bodlo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans antialiased">
        <AppProviders>
          <BodloNavbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <BodloAssistantWidget />
        </AppProviders>
      </body>
    </html>
  );
}
