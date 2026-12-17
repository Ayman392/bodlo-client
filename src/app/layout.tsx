import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { BodloAssistantWidget } from "@/components/assistant/BodloAssistantWidget";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { AppProviders } from "@/components/providers/AppProviders";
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
  title: {
    default: "Bodlo — Community Marketplace for Pre-Owned Goods",
    template: "%s | Bodlo",
  },
  description:
    "Buy and sell verified pre-owned goods safely within your community on Bodlo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <AppProviders>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <BodloAssistantWidget />
        </AppProviders>
      </body>
    </html>
  );
}
